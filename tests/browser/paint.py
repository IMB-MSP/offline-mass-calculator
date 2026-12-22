"""Paint only the script-free test fixtures. No browser profile, server or file navigation."""
import os
import sys
from pathlib import Path

os.environ.update(QT_QPA_PLATFORM='offscreen', QT_QUICK_BACKEND='software')
if sys.platform == 'darwin':
    os.environ['QTWEBENGINE_CHROMIUM_FLAGS'] = '--single-process --disable-gpu'

from PySide6.QtCore import QTimer
from PySide6.QtWidgets import QApplication
from PySide6.QtWebEngineWidgets import QWebEngineView
from PySide6.QtWebEngineCore import (QWebEngineSettings, QWebEngineUrlRequestInterceptor,
                                     qWebEngineChromiumVersion)


class LocalDataOnly(QWebEngineUrlRequestInterceptor):
    def interceptRequest(self, request):
        if request.requestUrl().scheme() != 'data':
            request.block(True)
            print('Unexpected resource request', file=sys.stderr, flush=True)
            os._exit(2)


app = QApplication(['IMB-MSP layout review'])
view = QWebEngineView()
blocker = LocalDataOnly()
view.page().profile().setUrlRequestInterceptor(blocker)
view.settings().setAttribute(QWebEngineSettings.JavascriptEnabled, False)
view.settings().setAttribute(QWebEngineSettings.LocalContentCanAccessFileUrls, False)
tasks = iter(sys.argv[1:])
print('Qt Chromium', qWebEngineChromiumVersion(), flush=True)


def next_fixture():
    global stem, width
    task = next(tasks, None)
    if not task:
        app.quit()
        return
    stem, size = task.split(':')
    width = int(size)
    source = Path(stem + '.html').read_text(encoding='utf8')
    if '<script' in source.lower():
        raise ValueError('Only inert snapshots are accepted')
    view.resize(width, 850)
    view.setHtml(source)


def fit():
    content = view.page().contentsSize()
    if content.width() > width + 1:
        print('Page overflow', stem, width, content.width(), file=sys.stderr, flush=True)
        app.exit(4)
        return
    view.resize(width, max(850, int(content.height()) + 10))
    QTimer.singleShot(250, capture)


def capture():
    target = f'{stem}-{width}.png'
    image = view.grab()
    if image.isNull() or not image.save(target):
        app.exit(5)
        return
    print(target, image.width(), image.height(), flush=True)
    QTimer.singleShot(0, next_fixture)


view.loadFinished.connect(lambda ok: QTimer.singleShot(450, fit) if ok else app.exit(3))
view.show()
QTimer.singleShot(45000, lambda: app.exit(6))
next_fixture()
sys.exit(app.exec())
