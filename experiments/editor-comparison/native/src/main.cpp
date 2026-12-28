#define UNICODE
#define _UNICODE
#include <windows.h>
#include <commctrl.h>
#include <algorithm>
#include <cctype>
#include <cstdint>
#include <iterator>
#include <string>
#include <vector>

#include "Scintilla.h"

namespace {
constexpr int ID_LOAD_1K = 1001;
constexpr int ID_LOAD_10K = 1002;
constexpr int ID_LOAD_100K = 1003;
constexpr int ID_LOAD_1M = 1004;
constexpr int ID_WRAP = 1005;
constexpr int ID_DIAGNOSE = 1006;
constexpr int ID_COMPLETE = 1007;
constexpr int ID_STATUS = 1008;

constexpr int STYLE_FORMULA_KEYWORD = 1;
constexpr int STYLE_FORMULA_NUMBER = 2;
constexpr int STYLE_FORMULA_STRING = 3;
constexpr int STYLE_FORMULA_REFERENCE = 4;

HWND g_editor = nullptr;
HWND g_status = nullptr;
HMODULE g_scintillaModule = nullptr;
bool g_wrap = false;
bool g_diagnosticEnabled = false;

LRESULT SendEditor(UINT message, WPARAM wParam = 0, LPARAM lParam = 0) {
    return g_editor ? SendMessageW(g_editor, message, wParam, lParam) : 0;
}

std::string BuildFormula(size_t targetBytes, bool broken = false) {
    static const char* fragments[] = {
        "IF(MOD(A1,2)=0,SUM(B2:C20),AVERAGE(D1:D20))",
        "IFERROR(XLOOKUP(A1,$B$2:$B$50,$C$2:$C$50),0)",
        "LET(_v,SEQUENCE(12),REDUCE(0,_v,LAMBDA(a,x,a+x)))"
    };
    std::string result = "=LET(_seed,1,_result,";
    size_t index = 0;
    while (result.size() < targetBytes) {
        result += fragments[index % 3];
        result += '+';
        ++index;
    }
    result += "1,_result)";
    if (broken) result += "+IF(A1>0";
    return result;
}

std::string GetEditorText() {
    const auto length = static_cast<size_t>(SendEditor(SCI_GETLENGTH));
    std::vector<char> buffer(length + 1, '\0');
    SendEditor(SCI_GETTEXT, static_cast<WPARAM>(buffer.size()), reinterpret_cast<LPARAM>(buffer.data()));
    return std::string(buffer.data(), length);
}

void SetStyle(int style, COLORREF foreground, bool bold = false) {
    SendEditor(SCI_STYLESETFORE, static_cast<WPARAM>(style), static_cast<LPARAM>(foreground));
    SendEditor(SCI_STYLESETBOLD, static_cast<WPARAM>(style), static_cast<LPARAM>(bold ? 1 : 0));
}

void ApplyDemoStyling() {
    const std::string text = GetEditorText();
    const size_t length = text.size();

    SendEditor(SCI_STARTSTYLING, 0, 0xFF);
    SendEditor(SCI_SETSTYLING, static_cast<WPARAM>(length), STYLE_DEFAULT);

    const std::string keywords[] = {
        "LET", "LAMBDA", "IF", "IFERROR", "FILTER", "MAP",
        "REDUCE", "SCAN", "SUM", "AVERAGE", "SEQUENCE", "XLOOKUP", "MOD"
    };

    auto isWord = [](unsigned char c) {
        return std::isalnum(c) || c == '_' || c == '.';
    };

    size_t i = 0;
    while (i < length) {
        const unsigned char c = static_cast<unsigned char>(text[i]);
        if (c == '"') {
            size_t end = i + 1;
            while (end < length) {
                if (text[end] == '"' && end + 1 < length && text[end + 1] == '"') {
                    end += 2;
                    continue;
                }
                if (text[end] == '"') {
                    ++end;
                    break;
                }
                ++end;
            }
            SendEditor(SCI_STARTSTYLING, static_cast<WPARAM>(i), 0xFF);
            SendEditor(SCI_SETSTYLING, static_cast<WPARAM>(end - i), STYLE_FORMULA_STRING);
            i = end;
            continue;
        }

        if (std::isdigit(c)) {
            size_t end = i + 1;
            while (end < length) {
                const unsigned char next = static_cast<unsigned char>(text[end]);
                if (!std::isdigit(next) && next != '.' && next != 'E' && next != 'e' && next != '+' && next != '-') break;
                ++end;
            }
            SendEditor(SCI_STARTSTYLING, static_cast<WPARAM>(i), 0xFF);
            SendEditor(SCI_SETSTYLING, static_cast<WPARAM>(end - i), STYLE_FORMULA_NUMBER);
            i = end;
            continue;
        }

        if (std::isalpha(c) || c == '_') {
            size_t end = i + 1;
            while (end < length && isWord(static_cast<unsigned char>(text[end]))) ++end;
            std::string word = text.substr(i, end - i);
            std::transform(word.begin(), word.end(), word.begin(), [](unsigned char ch) {
                return static_cast<char>(std::toupper(ch));
            });

            const bool isKeyword = std::find(std::begin(keywords), std::end(keywords), word) != std::end(keywords);
            const bool isReference = end - i <= 7 && end < length &&
                (std::isdigit(static_cast<unsigned char>(text[end])) ||
                 (end - i > 1 && std::isdigit(static_cast<unsigned char>(text[end - 1]))));
            if (isKeyword || isReference) {
                SendEditor(SCI_STARTSTYLING, static_cast<WPARAM>(i), 0xFF);
                SendEditor(SCI_SETSTYLING, static_cast<WPARAM>(end - i),
                    isKeyword ? STYLE_FORMULA_KEYWORD : STYLE_FORMULA_REFERENCE);
            }
            i = end;
            continue;
        }
        ++i;
    }
}

void ClearDiagnostic() {
    const auto length = SendEditor(SCI_GETLENGTH);
    SendEditor(SCI_SETINDICATORCURRENT, 1, 0);
    SendEditor(SCI_INDICATORCLEARRANGE, 0, length);
}

bool FindUnmatchedParenthesis(const std::string& text, size_t& position) {
    std::vector<size_t> stack;
    bool quoted = false;
    for (size_t i = 0; i < text.size(); ++i) {
        const char ch = text[i];
        if (ch == '"') {
            if (quoted && i + 1 < text.size() && text[i + 1] == '"') {
                ++i;
            } else {
                quoted = !quoted;
            }
            continue;
        }
        if (quoted) continue;
        if (ch == '(') stack.push_back(i);
        else if (ch == ')') {
            if (stack.empty()) {
                position = i;
                return true;
            }
            stack.pop_back();
        }
    }
    if (!stack.empty()) {
        position = stack.back();
        return true;
    }
    return false;
}

void RunDiagnostic() {
    ClearDiagnostic();
    const std::string text = GetEditorText();
    size_t position = 0;
    if (FindUnmatchedParenthesis(text, position)) {
        SendEditor(SCI_SETINDICATORCURRENT, 1, 0);
        SendEditor(SCI_INDICATORFILLRANGE, static_cast<WPARAM>(position), 1);
        SetWindowTextW(g_status, L"診断: 括弧の対応に問題があります（簡易チェック）");
    } else {
        SetWindowTextW(g_status, L"診断: 括弧の対応に問題は見つかりませんでした（簡易チェック）");
    }
}

void LoadFixture(size_t bytes, bool broken = false) {
    const std::string text = BuildFormula(bytes, broken);
    SendEditor(SCI_SETTEXT, 0, reinterpret_cast<LPARAM>(text.c_str()));
    ApplyDemoStyling();
    SendEditor(SCI_GOTOPOS, 0, 0);
    ClearDiagnostic();
    g_diagnosticEnabled = false;
    const std::wstring status = L"Loaded " + std::to_wstring(text.size()) + L" UTF-8 bytes";
    SetWindowTextW(g_status, status.c_str());
}

void UpdateLayout(HWND window) {
    RECT client{};
    GetClientRect(window, &client);
    const int width = client.right - client.left;
    const int height = client.bottom - client.top;
    const int toolbarHeight = 42;
    const int statusHeight = 26;
    int x = 8;
    const int y = 6;
    const int buttonHeight = 28;
    const int gap = 6;
    const int widths[] = {78, 86, 94, 78, 84, 92, 96};
    const int ids[] = {ID_LOAD_1K, ID_LOAD_10K, ID_LOAD_100K, ID_LOAD_1M, ID_WRAP, ID_DIAGNOSE, ID_COMPLETE};
    for (size_t i = 0; i < std::size(ids); ++i) {
        HWND button = GetDlgItem(window, ids[i]);
        if (button) {
            MoveWindow(button, x, y, widths[i], buttonHeight, TRUE);
            x += widths[i] + gap;
        }
    }
    if (g_editor) MoveWindow(g_editor, 0, toolbarHeight, width, height - toolbarHeight - statusHeight, TRUE);
    if (g_status) MoveWindow(g_status, 8, height - statusHeight, width - 16, statusHeight - 2, TRUE);
}

void CreateToolbarButton(HWND parent, int id, const wchar_t* text) {
    CreateWindowExW(0, L"BUTTON", text, WS_CHILD | WS_VISIBLE | BS_PUSHBUTTON,
        0, 0, 80, 28, parent, reinterpret_cast<HMENU>(static_cast<INT_PTR>(id)),
        GetModuleHandleW(nullptr), nullptr);
}

LRESULT CALLBACK WindowProc(HWND window, UINT message, WPARAM wParam, LPARAM lParam) {
    switch (message) {
    case WM_CREATE: {
        CreateToolbarButton(window, ID_LOAD_1K, L"1 KiB");
        CreateToolbarButton(window, ID_LOAD_10K, L"10 KiB");
        CreateToolbarButton(window, ID_LOAD_100K, L"100 KiB");
        CreateToolbarButton(window, ID_LOAD_1M, L"1 MiB");
        CreateToolbarButton(window, ID_WRAP, L"折り返し");
        CreateToolbarButton(window, ID_DIAGNOSE, L"括弧診断");
        CreateToolbarButton(window, ID_COMPLETE, L"補完");
        g_status = CreateWindowExW(0, L"STATIC", L"Scintilla 5.7.0 / UTF-8",
            WS_CHILD | WS_VISIBLE | SS_LEFT, 0, 0, 400, 24, window,
            reinterpret_cast<HMENU>(static_cast<INT_PTR>(ID_STATUS)), GetModuleHandleW(nullptr), nullptr);

        g_editor = CreateWindowExW(WS_EX_CLIENTEDGE, L"Scintilla", L"",
            WS_CHILD | WS_VISIBLE | WS_TABSTOP | WS_VSCROLL | WS_HSCROLL,
            0, 42, 800, 500, window, nullptr, GetModuleHandleW(nullptr), nullptr);
        if (!g_editor) {
            MessageBoxW(window, L"SciLexer.dll を読み込めませんでした。prepare.ps1 を実行してください。",
                L"Scintilla initialization failed", MB_ICONERROR | MB_OK);
            return -1;
        }

        SendEditor(SCI_SETCODEPAGE, SC_CP_UTF8, 0);
        SendEditor(SCI_SETUNDOCOLLECTION, 1, 0);
        SendEditor(SCI_SETWRAPMODE, SC_WRAP_NONE, 0);
        SendEditor(SCI_SETMARGINWIDTHN, 0, 0);
        SendEditor(SCI_SETMARGINWIDTHN, 1, 0);
        SendEditor(SCI_STYLESETFONT, STYLE_DEFAULT, reinterpret_cast<LPARAM>("Cascadia Code"));
        SendEditor(SCI_STYLESETSIZE, STYLE_DEFAULT, 12);
        SendEditor(SCI_STYLESETFORE, STYLE_DEFAULT, RGB(220, 226, 235));
        SendEditor(SCI_STYLESETBACK, STYLE_DEFAULT, RGB(13, 17, 23));
        SendEditor(SCI_STYLECLEARALL, 0, 0);
        SendEditor(SCI_SETCARETFORE, RGB(230, 237, 243), 0);
        SendEditor(SCI_SETSELFORE, 1, RGB(255, 255, 255));
        SendEditor(SCI_SETSELBACK, 1, RGB(38, 79, 120));

        SetStyle(STYLE_FORMULA_KEYWORD, RGB(121, 192, 255), true);
        SetStyle(STYLE_FORMULA_NUMBER, RGB(210, 168, 255));
        SetStyle(STYLE_FORMULA_STRING, RGB(165, 214, 167));
        SetStyle(STYLE_FORMULA_REFERENCE, RGB(255, 166, 87));

        SendEditor(SCI_INDICSETSTYLE, 1, INDIC_SQUIGGLE);
        SendEditor(SCI_INDICSETFORE, 1, RGB(248, 81, 73));
        SendEditor(SCI_INDICSETALPHA, 1, 160);
        LoadFixture(1024);
        UpdateLayout(window);
        return 0;
    }
    case WM_SIZE:
        UpdateLayout(window);
        return 0;
    case WM_COMMAND: {
        const int id = LOWORD(wParam);
        switch (id) {
        case ID_LOAD_1K: LoadFixture(1024); break;
        case ID_LOAD_10K: LoadFixture(10240); break;
        case ID_LOAD_100K: LoadFixture(102400); break;
        case ID_LOAD_1M: LoadFixture(1048576); break;
        case ID_WRAP:
            g_wrap = !g_wrap;
            SendEditor(SCI_SETWRAPMODE, g_wrap ? SC_WRAP_WORD : SC_WRAP_NONE, 0);
            SetWindowTextW(g_status, g_wrap ? L"折り返し: ON" : L"折り返し: OFF");
            break;
        case ID_DIAGNOSE:
            g_diagnosticEnabled = !g_diagnosticEnabled;
            if (g_diagnosticEnabled) RunDiagnostic();
            else {
                ClearDiagnostic();
                SetWindowTextW(g_status, L"診断: OFF");
            }
            break;
        case ID_COMPLETE: {
            const char* list = "AVERAGE IF IFERROR LAMBDA LET MAP REDUCE SCAN SEQUENCE SUM XLOOKUP";
            SendEditor(SCI_AUTOCSETIGNORECASE, 1, 0);
            SendEditor(SCI_AUTOCSHOW, 0, reinterpret_cast<LPARAM>(list));
            break;
        }
        default: break;
        }
        return 0;
    }
    case WM_NOTIFY: {
        const auto* notification = reinterpret_cast<const SCNotification*>(lParam);
        if (notification && notification->nmhdr.hwndFrom == g_editor) {
            if (notification->nmhdr.code == SCN_CHARADDED && notification->ch == '(') {
                const char* calltip = "IF(logical_test, value_if_true, value_if_false)";
                const auto position = SendEditor(SCI_GETCURRENTPOS);
                SendEditor(SCI_CALLTIPSHOW, static_cast<WPARAM>(position), reinterpret_cast<LPARAM>(calltip));
            } else if (notification->nmhdr.code == SCN_UPDATEUI) {
                const auto position = SendEditor(SCI_GETCURRENTPOS);
                const auto line = SendEditor(SCI_LINEFROMPOSITION, static_cast<WPARAM>(position), 0);
                const auto column = SendEditor(SCI_GETCOLUMN, static_cast<WPARAM>(position), 0);
                const auto anchor = SendEditor(SCI_GETANCHOR);
                const auto selected = static_cast<size_t>(position > anchor ? position - anchor : anchor - position);
                const std::wstring status = L"UTF-8 byte " + std::to_wstring(position) +
                    L" | Line " + std::to_wstring(line + 1) +
                    L" | Column " + std::to_wstring(column + 1) +
                    L" | Selection " + std::to_wstring(selected);
                SetWindowTextW(g_status, status.c_str());
            }
        }
        return 0;
    }
    case WM_DESTROY:
        PostQuitMessage(0);
        return 0;
    default:
        return DefWindowProcW(window, message, wParam, lParam);
    }
}

} // namespace

int WINAPI wWinMain(HINSTANCE instance, HINSTANCE, PWSTR, int showCommand) {
    g_scintillaModule = LoadLibraryW(L"Scintilla.dll");
    if (!g_scintillaModule) {
        g_scintillaModule = LoadLibraryW(L"SciLexer.dll");
    }
    if (!g_scintillaModule) {
        MessageBoxW(nullptr, L"Scintilla.dll / SciLexer.dll が見つかりません。prepare.ps1 を実行してください。",
            L"Scintilla DLL missing", MB_ICONERROR | MB_OK);
        return 1;
    }

    INITCOMMONCONTROLSEX controls{ sizeof(controls), ICC_STANDARD_CLASSES };
    InitCommonControlsEx(&controls);

    WNDCLASSEXW windowClass{};
    windowClass.cbSize = sizeof(windowClass);
    windowClass.hInstance = instance;
    windowClass.lpfnWndProc = WindowProc;
    windowClass.hCursor = LoadCursorW(nullptr, IDC_IBEAM);
    windowClass.hIcon = LoadIconW(nullptr, IDI_APPLICATION);
    windowClass.hbrBackground = reinterpret_cast<HBRUSH>(COLOR_WINDOW + 1);
    windowClass.lpszClassName = L"ExcelerScintillaComparisonWindow";
    if (!RegisterClassExW(&windowClass)) return 2;

    HWND window = CreateWindowExW(0, windowClass.lpszClassName,
        L"Exceler — Scintilla Comparison Lab",
        WS_OVERLAPPEDWINDOW, CW_USEDEFAULT, CW_USEDEFAULT, 1200, 820,
        nullptr, nullptr, instance, nullptr);
    if (!window) return 3;

    ShowWindow(window, showCommand);
    UpdateWindow(window);

    MSG message{};
    while (GetMessageW(&message, nullptr, 0, 0) > 0) {
        TranslateMessage(&message);
        DispatchMessageW(&message);
    }

    if (g_scintillaModule) FreeLibrary(g_scintillaModule);
    return static_cast<int>(message.wParam);
}
