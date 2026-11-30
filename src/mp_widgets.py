"""Compile the lesson author's declarative diagrams with tree-sitter and tree-sitter-javascript.

Only recognized expression and markup nodes are emitted. The reader interprets the
result as inert data; no JavaScript supplied by a lesson is executed.
"""
from functools import lru_cache
from html import escape, unescape
import json
import re
from tree_sitter import Language, Parser
import tree_sitter_javascript

PARSER = Parser(Language(tree_sitter_javascript.language()))
BLOCK = re.compile(r'\{#each\b|\{#if\b|\{:(?:else if|else)\b|\{/(?:each|if)\}')
FORBIDDEN = {'__proto__', 'constructor', 'prototype'}


def normalize(source):
    """Express the notation's each and if containers as ordinary JSX fragments."""
    source = re.sub(r'>((?:[^<{]|&(?!amp;))*?) & ([^<{]*?)<', lambda m:'>'+m[1]+' &amp; '+m[2]+'<', source)
    source = re.sub(r'(?m)^([ \t]*)\\\[\s*\n([\s\S]*?)\n[ \t]*\\\]\s*$', lambda m:m[1]+'<math block value={'+json.dumps(m[2].strip(),ensure_ascii=False)+'}/>', source)
    source = re.sub(r'(?m)^([ \t]*)\*\*([^*\n]+)\*\*\s*$', r'\1<title>\2</title>', source)
    out, stack, cursor = [], [], 0
    for hit in BLOCK.finditer(source):
        if hit.start() < cursor:
            continue
        out.append(source[cursor:hit.start()])
        tag = hit.group()
        if tag in ('{/each}', '{/if}'):
            kind, branches = stack.pop()
            if tag != '{/' + kind + '}':
                raise ValueError(f'Unmatched {tag}')
            out.append('</>)' + (':null' if kind == 'if' and not branches else '') + '}')
            cursor = hit.end()
            continue
        level, end, quote, skip = 1, hit.end(), None, False
        while end < len(source) and level:
            char = source[end]
            if skip:
                skip = False
            elif quote:
                if char == '\\': skip = True
                elif char == quote: quote = None
            elif char in ('"', "'", '`'): quote = char
            elif char == '{': level += 1
            elif char == '}': level -= 1
            end += 1
        if level:
            raise ValueError('Unclosed flow expression')
        expr = source[hit.end():end-1].strip()
        if tag == '{#each':
            array, variables = expr.rsplit(' as ', 1)
            out.append('{(' + array + ').map((' + variables + ')=><>')
            stack.append(('each', False))
        elif tag == '{#if':
            out.append('{(' + expr + ')?(<>')
            stack.append(('if', False))
        else:
            out.append('</>):' + ('(' + expr + ')?(<>' if expr else '(<>'))
            stack[-1] = ('if', not expr)
        cursor = end
    out.append(source[cursor:])
    if stack:
        raise ValueError('Unclosed flow container')
    return ''.join(out)


def name(node):
    return node.text.decode()


def string_value(raw):
    # Source strings use JS escapes; keep unknown escapes verbatim for LaTeX.
    return re.sub(r"""\\([\\"'`nrt$])""", lambda m: {'n':'\n','r':'\r','t':'\t'}.get(m[1],m[1]), raw)


def convert(n):
    k, kids = n.type, n.named_children
    field = n.child_by_field_name
    if k in ('program', 'expression_statement', 'parenthesized_expression', 'jsx_expression','template_substitution'):
        return convert(kids[0]) if kids else None
    if k in ('jsx_element','jsx_self_closing_element'):
        opening = field('open_tag') if k == 'jsx_element' else n
        tag = opening.child_by_field_name('name')
        attrs = {}
        for a in opening.children_by_field_name('attribute'):
            if a.type != 'jsx_attribute': raise ValueError('Unsupported spread attribute')
            akey = name(a.named_children[0])
            attrs[akey] = convert(a.named_children[1]) if len(a.named_children)>1 else True
        children = [convert(c) for c in kids[1:-1] if c.type!='comment'] if k=='jsx_element' else []
        return ['el', name(tag) if tag else 'fragment', attrs, children]
    if k in ('jsx_text','html_character_reference'):
        return unescape(re.sub(r'\s+', ' ', name(n)))
    if k in ('string', 'string_fragment', 'escape_sequence'):
        raw = name(n)
        return string_value(raw[1:-1] if k=='string' else raw)
    if k == 'number':
        return float(name(n)) if re.search('[.eE]', name(n)) else int(name(n))
    if k in ('true','false','null','undefined'):
        return {'true':True,'false':False}.get(k)
    if k in ('identifier','shorthand_property_identifier'):
        return ['var',name(n)]
    if k == 'object':
        entries = {}
        for kid in kids:
            key = kid.child_by_field_name('key')
            key = (convert(key) if key.type=='string' else name(key)) if key else name(kid)
            if key in FORBIDDEN: raise ValueError('Forbidden object property')
            entries[key] = convert(kid.child_by_field_name('value') or kid)
        return ['obj',entries]
    if k in ('array','template_string','spread_element'):
        return [{'array':'arr','template_string':'str','spread_element':'spread'}[k],*[convert(c) for c in kids]]
    if k in ('binary_expression','unary_expression'):
        return [name(field('operator')), *[convert(c) for c in kids]]
    if k == 'ternary_expression':
        return ['?',*[convert(c) for c in kids]]
    if k in ('subscript_expression','member_expression'):
        member = field('index') if k=='subscript_expression' else field('property')
        return ['get',convert(field('object')),convert(member) if k=='subscript_expression' else name(member)]
    if k in ('call_expression','new_expression'):
        fn = field('function') or field('constructor')
        return ['call',convert(fn),*[convert(c) for c in field('arguments').named_children]]
    if k == 'arrow_function':
        params = field('parameters')
        params = [name(x) for x in params.named_children] if params else [name(field('parameter'))]
        return ['fn',params,convert(field('body'))]
    if k == 'statement_block':
        return ['block',*[convert(c) for c in kids if c.type!='comment']]
    if k == 'return_statement':
        return convert(kids[0])
    if k == 'lexical_declaration' and len(kids)==1:
        decl = kids[0]
        return ['let',name(decl.child_by_field_name('name')),convert(decl.child_by_field_name('value'))]
    raise ValueError(f'Unsupported {k}: {name(n)[:120]}')


@lru_cache(maxsize=2048)
def expression(source):
    parsed = PARSER.parse(('('+source+')').encode()).root_node
    if parsed.has_error:
        cursor=[parsed]
        while cursor:
            el=cursor.pop(0)
            if el.is_error or el.is_missing:
                raise ValueError(f'Invalid markup at {el.start_point}: {name(el)[:180]}')
            cursor.extend(x for x in el.children if x.has_error or x.is_missing)
        raise ValueError('Invalid lesson markup')
    return convert(parsed)


@lru_cache(maxsize=36)
def declarations(source):
    table={}
    for decl in re.findall(r'^[ \t]*\{@body\s+const\s+(.+?)\}\s*$',source,re.M):
        lhs,_,rhs=decl.partition('=')
        lhs,rhs=lhs.strip(),rhs.strip().rstrip(';')
        state=re.fullmatch(r'\[\s*(\w+)\s*,\s*(\w+)\s*\]',lhs)
        if state and rhs.startswith('DIL.useState(') and rhs.endswith(')'):
            nm,setter=state.groups()
            table[nm]=[nm,expression(rhs[len('DIL.useState('):-1]),setter]
            table[setter]=table[nm]
        elif re.fullmatch(r'\w+',lhs):
            table[lhs]=[lhs,expression(rhs)]
    return table


def variables(tree):
    if isinstance(tree,list):
        if tree and tree[0]=='var': yield tree[1]
        else:
            for child in tree: yield from variables(child)
    elif isinstance(tree,dict):
        for value in tree.values(): yield from variables(value)


def render_widget(source, language='en', *, source_context='', slots=()):
    tree=expression(normalize(source.strip()))
    all_defs=declarations(source_context)
    needed={}
    def add(key):
        if key not in all_defs: return
        definition=all_defs[key]
        if definition[0] in needed:return
        needed[definition[0]]=definition
        for other in variables(definition[1]): add(other)
    for var in variables(tree): add(var)
    ordered=[d for key,d in all_defs.items() if key==d[0] and key in needed]
    data=json.dumps({'tree':tree,'vars':ordered},ensure_ascii=False,separators=(',',':'),allow_nan=False)
    slot_html=''.join(f'<div data-mp-slot="{i}">{html}</div>' for i,html in enumerate(slots))
    return '<figure class="mp-widget" data-mp-widget="'+escape(data,quote=True)+'" data-widget-language="'+('pl' if language=='pl' else 'en')+'">'+slot_html+'</figure>'
