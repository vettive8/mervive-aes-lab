import ctypes
from ctypes import wintypes
u32 = ctypes.windll.user32

def window_title(pid):
    titles = []
    @ctypes.WINFUNCTYPE(wintypes.BOOL,wintypes.HWND,wintypes.LPARAM)
    def visit(hwnd,unused):
        owner=wintypes.DWORD()
        u32.GetWindowThreadProcessId(hwnd,ctypes.byref(owner))
        if owner.value == pid and u32.IsWindowVisible(hwnd):
            buf=ctypes.create_unicode_buffer(512)
            u32.GetWindowTextW(hwnd,buf,len(buf))
            if buf.value: titles.append(buf.value)
        return True
    u32.EnumWindows(visit,0)
    return ' '.join(titles)
