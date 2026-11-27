using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using Microsoft.Web.WebView2.Core;

static class LessonExport {
    static bool IsChat(string url) {
        Uri uri;
        return Uri.TryCreate(url, UriKind.Absolute, out uri) && uri.Scheme == "https" && uri.IsDefaultPort && uri.Host == "chatgpt.com";
    }
    sealed class Request { public string lessonExportId {get;set;} public string[] urls {get;set;} }
    static readonly string Script = ReadScript("LessonExport.js");
    static readonly string Navigation = ReadScript("PromptNavigation.js");
    static string ReadScript(string name) {
        using (var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream(name))
        using (var reader = new StreamReader(stream)) return reader.ReadToEnd();
    }
    public static async Task Attach(CoreWebView2 core) {
        await core.AddScriptToExecuteOnDocumentCreatedAsync(Script);
        await core.AddScriptToExecuteOnDocumentCreatedAsync(Navigation);
        bool busy = false;
        core.WebMessageReceived += async (s,e) => {
            if (busy || !IsChat(e.Source)) return;
            busy = true;
            try {
                var json = new JavaScriptSerializer { MaxJsonLength = int.MaxValue };
                var req = json.Deserialize<Request>(e.WebMessageAsJson);
                Guid id;
                if (req == null || !Guid.TryParse(req.lessonExportId, out id) || req.urls == null) return;
                string source = e.Source;
                var snapshot = await core.CallDevToolsProtocolMethodAsync("Page.captureSnapshot", "{}");
                var data = json.Deserialize<Dictionary<string,string>>(snapshot);
                var images = ReadImages(data["data"], new HashSet<string>(req.urls));
                if (core.Source == source) core.PostWebMessageAsJson(json.Serialize(new {req.lessonExportId, images}));
            } catch (Exception ex) { System.Diagnostics.Debug.WriteLine(ex); }
            finally { busy = false; }
        };
    }
    static Dictionary<string,string> ReadImages(string archive, HashSet<string> wanted) {
        var images = new Dictionary<string,string>();
        int end = archive.IndexOf("\r\n\r\n",StringComparison.Ordinal);
        if (end < 0) return images;
        var boundary = Regex.Match(archive.Substring(0,end), "boundary=\"([^\"]+)\"",RegexOptions.IgnoreCase);
        if (!boundary.Success) return images;
        foreach (string part in archive.Split(new[]{"--"+boundary.Groups[1].Value},StringSplitOptions.None)) {
            int cut = part.IndexOf("\r\n\r\n", StringComparison.Ordinal);
            if (cut < 0) continue;
            string head = Regex.Replace(part.Substring(0,cut),"\r\n[ \t]+","");
            string url = Regex.Match(head,@"(?im)^Content-Location:[ \t]*([^\r\n]+)").Groups[1].Value.Trim();
            string mime = Regex.Match(head,@"(?im)^Content-Type:[ \t]*(image/[a-z0-9.+-]+)").Groups[1].Value;
            if (wanted.Contains(url) && mime.Length > 0 && Regex.IsMatch(head,@"(?im)^Content-Transfer-Encoding:[ \t]*base64")) {
                images[url] = "data:"+mime+";base64,"+Regex.Replace(part.Substring(cut+4),@"\s","");
            }
        }
        return images;
    }
}
