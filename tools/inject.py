#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""inject.py —— 往游戏窗口发合成输入（鼠标 / 键盘 / 滚轮）。

只做「发事件」，不做任何游戏逻辑。坐标是**主屏**的绝对像素（游戏在 DISPLAY1）。

    python tools/inject.py pos                     # 读当前光标位置
    python tools/inject.py move 500 375            # 移动光标（不点击）
    python tools/inject.py click 500 375           # 左键单击
    python tools/inject.py click 500 375 --button right
    python tools/inject.py key esc                 # 按一下
    python tools/inject.py key f1 --hold 0.6       # 按住 0.6 秒
    python tools/inject.py scroll -3               # 滚轮（负=向下）
    python tools/inject.py focus                   # 把游戏窗口切到前台

注意：键盘事件发给**当前焦点窗口**；要发给游戏得先 `focus`（或用鼠标点一下游戏区）。
"""
from __future__ import annotations

import argparse
import ctypes
import sys
import time

user32 = ctypes.windll.user32

MOUSEEVENTF_MOVE = 0x0001
MOUSEEVENTF_ABSOLUTE = 0x8000
MOUSEEVENTF_LEFTDOWN = 0x0002
MOUSEEVENTF_LEFTUP = 0x0004
MOUSEEVENTF_RIGHTDOWN = 0x0008
MOUSEEVENTF_RIGHTUP = 0x0010
MOUSEEVENTF_WHEEL = 0x0800
KEYEVENTF_KEYUP = 0x0002

KEYS = {
    "esc": 0x1B, "enter": 0x0D, "space": 0x20, "tab": 0x09, "back": 0x08,
    "shift": 0x10, "ctrl": 0x11, "alt": 0x12,
    "up": 0x26, "down": 0x28, "left": 0x25, "right": 0x27,
    "f1": 0x70, "f2": 0x71, "f3": 0x72, "f4": 0x73, "f5": 0x74, "f6": 0x75,
    "f7": 0x76, "f8": 0x77, "f9": 0x78, "f10": 0x79, "f11": 0x7A, "f12": 0x7B,
}


class MOUSEINPUT(ctypes.Structure):
    _fields_ = [("dx", ctypes.c_long), ("dy", ctypes.c_long),
                ("mouseData", ctypes.c_ulong), ("dwFlags", ctypes.c_ulong),
                ("time", ctypes.c_ulong), ("dwExtraInfo", ctypes.POINTER(ctypes.c_ulong))]


class KEYBDINPUT(ctypes.Structure):
    _fields_ = [("wVk", ctypes.c_ushort), ("wScan", ctypes.c_ushort),
                ("dwFlags", ctypes.c_ulong), ("time", ctypes.c_ulong),
                ("dwExtraInfo", ctypes.POINTER(ctypes.c_ulong))]


class INPUT(ctypes.Structure):
    class _U(ctypes.Union):
        _fields_ = [("mi", MOUSEINPUT), ("ki", KEYBDINPUT)]

    _anonymous_ = ("u",)
    _fields_ = [("type", ctypes.c_ulong), ("u", _U)]


def _send(*inputs) -> int:
    arr = (INPUT * len(inputs))(*inputs)
    return user32.SendInput(len(inputs), arr, ctypes.sizeof(INPUT))


def _mouse(flags: int, dx: int = 0, dy: int = 0, data: int = 0) -> int:
    inp = INPUT(type=0)          # INPUT_MOUSE
    inp.mi = MOUSEINPUT(dx, dy, data & 0xFFFFFFFF, flags, 0, None)
    return _send(inp)


def screen_size() -> tuple[int, int]:
    return user32.GetSystemMetrics(0), user32.GetSystemMetrics(1)


def to_abs(x: int, y: int) -> tuple[int, int]:
    w, h = screen_size()
    return int(x * 65535 / max(w - 1, 1)), int(y * 65535 / max(h - 1, 1))


def move(x: int, y: int) -> None:
    ax, ay = to_abs(x, y)
    _mouse(MOUSEEVENTF_MOVE | MOUSEEVENTF_ABSOLUTE, ax, ay)
    time.sleep(0.03)


def click(x: int, y: int, button: str = "left") -> None:
    move(x, y)
    down, up = ((MOUSEEVENTF_LEFTDOWN, MOUSEEVENTF_LEFTUP) if button == "left"
                else (MOUSEEVENTF_RIGHTDOWN, MOUSEEVENTF_RIGHTUP))
    _mouse(down)
    time.sleep(0.05)
    _mouse(up)


def key(vk: int, hold: float = 0.05) -> None:
    down = INPUT(type=1)
    down.ki = KEYBDINPUT(vk, 0, 0, 0, None)
    up = INPUT(type=1)
    up.ki = KEYBDINPUT(vk, 0, KEYEVENTF_KEYUP, 0, None)
    _send(down)
    time.sleep(hold)
    _send(up)


def scroll(notches: int) -> None:
    _mouse(MOUSEEVENTF_WHEEL, data=(notches * 120) & 0xFFFFFFFF)


def focus(title: str = "AzurPromilia") -> bool:
    """把标题含 title 的窗口切到前台。

    Windows 默认禁止后台进程抢前台，直接 SetForegroundWindow 经常被静默忽略
    （表现就是：截图里有游戏、但游戏其实已经失焦暂停，点什么都没反应）。
    这里用 AttachThreadInput 把自己的输入队列挂到当前前台线程上再切。
    """
    hwnds = []

    @ctypes.WINFUNCTYPE(ctypes.c_bool, ctypes.c_void_p, ctypes.c_void_p)
    def cb(hwnd, _lparam):
        n = user32.GetWindowTextLengthW(hwnd)
        if n:
            buf = ctypes.create_unicode_buffer(n + 1)
            user32.GetWindowTextW(hwnd, buf, n + 1)
            if title.lower() in buf.value.lower() and user32.IsWindowVisible(hwnd):
                hwnds.append(hwnd)
        return True

    user32.EnumWindows(cb, 0)
    if not hwnds:
        return False
    hwnd = hwnds[0]

    if user32.IsIconic(hwnd):
        user32.ShowWindow(hwnd, 9)          # SW_RESTORE

    fg = user32.GetForegroundWindow()
    if fg == hwnd:
        return True

    kernel32 = ctypes.windll.kernel32
    fg_thread = user32.GetWindowThreadProcessId(fg, None)
    me_thread = kernel32.GetCurrentThreadId()
    attached = False
    if fg_thread and fg_thread != me_thread:
        attached = bool(user32.AttachThreadInput(me_thread, fg_thread, True))
    try:
        user32.BringWindowToTop(hwnd)
        user32.SetForegroundWindow(hwnd)
        user32.SetFocus(hwnd)
    finally:
        if attached:
            user32.AttachThreadInput(me_thread, fg_thread, False)
    time.sleep(0.35)
    return user32.GetForegroundWindow() == hwnd


def main() -> int:
    ap = argparse.ArgumentParser(description="合成输入")
    ap.add_argument("action", choices=["pos", "move", "click", "key", "scroll", "focus"])
    ap.add_argument("args", nargs="*")
    ap.add_argument("--button", default="left")
    ap.add_argument("--hold", type=float, default=0.05)
    a = ap.parse_args()

    if a.action == "pos":
        pt = ctypes.wintypes.POINT() if hasattr(ctypes, "wintypes") else None
        import ctypes.wintypes as wt
        pt = wt.POINT()
        user32.GetCursorPos(ctypes.byref(pt))
        print(f"cursor=({pt.x},{pt.y}) screen={screen_size()}")
    elif a.action == "move":
        move(int(a.args[0]), int(a.args[1]))
        print(f"moved to {a.args[0]},{a.args[1]}")
    elif a.action == "click":
        click(int(a.args[0]), int(a.args[1]), a.button)
        print(f"clicked {a.args[0]},{a.args[1]} ({a.button})")
    elif a.action == "key":
        name = a.args[0].lower()
        vk = KEYS.get(name)
        if vk is None:
            vk = ord(name[0].upper())
        key(vk, a.hold)
        print(f"key {name} (vk=0x{vk:02X})")
    elif a.action == "scroll":
        scroll(int(a.args[0]))
        print(f"scroll {a.args[0]}")
    elif a.action == "focus":
        ok = focus(a.args[0] if a.args else "AzurPromilia")
        print("focused" if ok else "not found")
        return 0 if ok else 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
