from pathlib import Path
p = Path(__file__).resolve().parent
html = (p / 'index.html').read_text(encoding='utf-8')
html = html.replace('<link rel="stylesheet" href="style.css">', '<style>\n' + (p/'style.css').read_text(encoding='utf-8') + '\n</style>')
html = html.replace('<script defer src="route.js"></script><script defer src="app.js"></script>', '')
scripts = '\n'.join((p/n).read_text(encoding='utf-8') for n in ['route.js','app.js'])
html = html.replace('</body>', '<script>\n' + scripts + '\n</script>\n</body>')
(p / 'steplight.html').write_text(html, encoding='utf-8')
