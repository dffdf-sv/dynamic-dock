#pragma once
#include <cstdarg>
#include <cstdlib>
#include <fstream>
#include <filesystem>
#include <map>
#include <mutex>
#include <sstream>
#include <string>
#include <vector>
#include <windows.h>
#include "standalone_defaults.hpp"

namespace DynamicDockStandalone {
inline std::mutex g_mutex;
inline std::map<std::wstring, std::wstring> g_values;
inline std::map<std::wstring, std::wstring> g_runtimeValues;
inline std::wstring g_configPath;
inline std::wstring g_storagePath;
inline std::mutex g_logMutex;

inline std::wstring Utf8ToWide(const std::string& value) {
    if (value.empty()) return {};
    int count = MultiByteToWideChar(CP_UTF8, 0, value.data(), (int)value.size(), nullptr, 0);
    std::wstring result((size_t)(count > 0 ? count : 0), L'\0');
    if (count > 0) MultiByteToWideChar(CP_UTF8, 0, value.data(), (int)value.size(), result.data(), count);
    return result;
}
inline std::string WideToUtf8(const std::wstring& value) {
    if (value.empty()) return {};
    int count = WideCharToMultiByte(CP_UTF8, 0, value.data(), (int)value.size(), nullptr, 0, nullptr, nullptr);
    std::string result((size_t)(count > 0 ? count : 0), '\0');
    if (count > 0) WideCharToMultiByte(CP_UTF8, 0, value.data(), (int)value.size(), result.data(), count, nullptr, nullptr);
    return result;
}
inline std::wstring AppDataRoot() {
    wchar_t buffer[MAX_PATH]{};
    DWORD n = GetEnvironmentVariableW(L"APPDATA", buffer, ARRAYSIZE(buffer));
    if (n == 0 || n >= ARRAYSIZE(buffer)) {
        n = GetEnvironmentVariableW(L"LOCALAPPDATA", buffer, ARRAYSIZE(buffer));
    }
    if (n == 0 || n >= ARRAYSIZE(buffer)) return L".";
    return buffer;
}
inline std::wstring ConfigPath() {
    return AppDataRoot() + L"\\DynamicDock\\settings.json";
}
inline std::wstring RuntimePath() {
    return AppDataRoot() + L"\\DynamicDock\\runtime-values.json";
}
inline std::wstring StoragePath() {
    wchar_t buffer[MAX_PATH]{};
    DWORD n = GetEnvironmentVariableW(L"LOCALAPPDATA", buffer, ARRAYSIZE(buffer));
    std::wstring root = (n > 0 && n < ARRAYSIZE(buffer)) ? std::wstring(buffer) : AppDataRoot();
    return root + L"\\DynamicDock\\IslandData";
}
inline std::wstring JsonValueToString(const SharedJson::Json& value) {
    switch (value.type) {
        case SharedJson::Json::Type::String: return Utf8ToWide(value.str);
        case SharedJson::Json::Type::Bool: return value.b ? L"true" : L"false";
        case SharedJson::Json::Type::Number: {
            std::ostringstream out;
            out << value.num;
            return Utf8ToWide(out.str());
        }
        default: return L"";
    }
}
inline std::string EscapeJson(const std::string& value) {
    std::string out;
    for (unsigned char c : value) {
        switch (c) {
            case '"': out += "\\\""; break;
            case '\\': out += "\\\\"; break;
            case '\b': out += "\\b"; break;
            case '\f': out += "\\f"; break;
            case '\n': out += "\\n"; break;
            case '\r': out += "\\r"; break;
            case '\t': out += "\\t"; break;
            default:
                if (c < 0x20) {
                    char escaped[7]{};
                    sprintf_s(escaped, "\\u%04x", (unsigned)c);
                    out += escaped;
                } else out.push_back((char)c);
        }
    }
    return out;
}
inline void SaveLocked() {
    std::filesystem::path path(g_configPath);
    std::error_code ec;
    std::filesystem::create_directories(path.parent_path(), ec);
    std::ofstream file(path, std::ios::binary | std::ios::trunc);
    if (!file) return;
    file << "{\n";
    bool first = true;
    for (const auto& entry : g_values) {
        if (!first) file << ",\n";
        first = false;
        file << "  \"" << EscapeJson(WideToUtf8(entry.first)) << "\": \"" << EscapeJson(WideToUtf8(entry.second)) << "\"";
    }
    file << "\n}\n";
}
inline void LoadDefaultsLocked() {
    SharedJson::Json root;
    if (!SharedJson::ParseJson(kDefaultSettingsJson, &root) || root.type != SharedJson::Json::Type::Object) return;
    for (const auto& entry : root.obj) g_values[Utf8ToWide(entry.first)] = JsonValueToString(entry.second);
}
inline void LoadUserFileLocked() {
    std::ifstream file(std::filesystem::path(g_configPath), std::ios::binary);
    if (!file) return;
    std::string bytes((std::istreambuf_iterator<char>(file)), std::istreambuf_iterator<char>());
    SharedJson::Json root;
    if (!SharedJson::ParseJson(bytes, &root) || root.type != SharedJson::Json::Type::Object) return;
    for (const auto& entry : root.obj) g_values[Utf8ToWide(entry.first)] = JsonValueToString(entry.second);
}
inline void LoadRuntimeFileLocked() {
    std::ifstream file(std::filesystem::path(RuntimePath()), std::ios::binary);
    if (!file) return;
    std::string bytes((std::istreambuf_iterator<char>(file)), std::istreambuf_iterator<char>());
    SharedJson::Json root;
    if (!SharedJson::ParseJson(bytes, &root) || root.type != SharedJson::Json::Type::Object) return;
    for (const auto& entry : root.obj) g_runtimeValues[Utf8ToWide(entry.first)] = JsonValueToString(entry.second);
}
inline void SaveRuntimeLocked() {
    std::filesystem::path path(RuntimePath());
    std::error_code ec;
    std::filesystem::create_directories(path.parent_path(), ec);
    std::ofstream file(path, std::ios::binary | std::ios::trunc);
    if (!file) return;
    file << "{\n";
    bool first = true;
    for (const auto& entry : g_runtimeValues) {
        if (!first) file << ",\n";
        first = false;
        file << "  \"" << EscapeJson(WideToUtf8(entry.first)) << "\": \"" << EscapeJson(WideToUtf8(entry.second)) << "\"";
    }
    file << "\n}\n";
}
inline void Initialize() {
    std::lock_guard lock(g_mutex);
    g_configPath = ConfigPath();
    g_storagePath = StoragePath();
    std::error_code ec;
    std::filesystem::create_directories(std::filesystem::path(g_configPath).parent_path(), ec);
    std::filesystem::create_directories(std::filesystem::path(g_storagePath), ec);
    g_values.clear();
    LoadDefaultsLocked();
    LoadUserFileLocked();

    // Older standalone builds forcibly disabled the volume module for the
    // Bloom-style right-edge OSD. Migrate that old default once, while keeping
    // any later user choice intact.
    const bool volumeSideOsmigrated =
        g_values[L"App.VolumeSideOsdMigrated"] == L"true";
    if (!volumeSideOsmigrated) {
        g_values[L"Modules.Volume"] = L"true";
        g_values[L"App.VolumeSideOsdMigrated"] = L"true";
    }

    const bool brightnessSideOsdMigrated =
        g_values[L"App.BrightnessSideOsdMigrated"] == L"true";
    if (!brightnessSideOsdMigrated) {
        g_values[L"Modules.Brightness"] = L"true";
        g_values[L"App.BrightnessSideOsdMigrated"] = L"true";
    }

    g_runtimeValues.clear();
    LoadRuntimeFileLocked();
    if (!volumeSideOsmigrated || !brightnessSideOsdMigrated || !std::filesystem::exists(std::filesystem::path(g_configPath), ec)) SaveLocked();
}
inline void Reload() {
    std::lock_guard lock(g_mutex);
    g_values.clear();
    LoadDefaultsLocked();
    LoadUserFileLocked();
}
inline std::wstring GetValue(const std::wstring& key) {
    std::lock_guard lock(g_mutex);
    auto it = g_values.find(key);
    return it == g_values.end() ? L"" : it->second;
}
inline std::wstring GetRuntimeValue(const std::wstring& key) {
    std::lock_guard lock(g_mutex);
    auto it = g_runtimeValues.find(key);
    return it == g_runtimeValues.end() ? L"" : it->second;
}
inline void SetValue(const std::wstring& key, const std::wstring& value) {
    std::lock_guard lock(g_mutex);
    g_runtimeValues[key] = value;
    SaveRuntimeLocked();
}
inline std::wstring GetConfigPathValue() {
    std::lock_guard lock(g_mutex);
    return g_configPath.empty() ? ConfigPath() : g_configPath;
}
inline std::wstring GetStoragePathValue() {
    std::lock_guard lock(g_mutex);
    return g_storagePath.empty() ? StoragePath() : g_storagePath;
}
inline std::wstring FormatKey(PCWSTR format, va_list args) {
    wchar_t buffer[1024]{};
    _vsnwprintf_s(buffer, ARRAYSIZE(buffer), _TRUNCATE, format ? format : L"", args);
    return buffer;
}
} // namespace DynamicDockStandalone

inline int Wh_GetIntSetting(PCWSTR key) {
    const std::wstring value = DynamicDockStandalone::GetValue(key ? key : L"");
    if (_wcsicmp(value.c_str(), L"true") == 0) return 1;
    if (_wcsicmp(value.c_str(), L"false") == 0 || value.empty()) return 0;
    return _wtoi(value.c_str());
}
inline int Wh_GetIntValue(PCWSTR key, int defaultValue) {
    const std::wstring value = DynamicDockStandalone::GetRuntimeValue(key ? key : L"");
    if (value.empty()) return defaultValue;
    if (_wcsicmp(value.c_str(), L"true") == 0) return 1;
    if (_wcsicmp(value.c_str(), L"false") == 0) return 0;
    wchar_t* end = nullptr;
    long parsed = wcstol(value.c_str(), &end, 10);
    return end != value.c_str() ? (int)parsed : defaultValue;
}
inline void Wh_SetIntValue(PCWSTR key, int value) {
    DynamicDockStandalone::SetValue(key ? key : L"", std::to_wstring(value));
}
inline PCWSTR Wh_GetStringSetting(PCWSTR format, ...) {
    va_list args;
    va_start(args, format);
    const std::wstring key = DynamicDockStandalone::FormatKey(format, args);
    va_end(args);
    const std::wstring value = DynamicDockStandalone::GetValue(key);
    return _wcsdup(value.c_str());
}
inline void Wh_FreeStringSetting(PCWSTR value) {
    free((void*)value);
}
inline BOOL Wh_GetModStoragePath(PWSTR path, size_t capacity) {
    if (!path || capacity == 0) return FALSE;
    const std::wstring value = DynamicDockStandalone::GetStoragePathValue();
    if (value.size() + 1 > capacity) return FALSE;
    wcscpy_s(path, capacity, value.c_str());
    return TRUE;
}
inline void Wh_Log(PCWSTR format, ...) {
    wchar_t buffer[4096]{};
    va_list args;
    va_start(args, format);
    _vsnwprintf_s(buffer, ARRAYSIZE(buffer), _TRUNCATE, format ? format : L"", args);
    va_end(args);
    OutputDebugStringW(buffer);
    OutputDebugStringW(L"\r\n");
    std::lock_guard lock(DynamicDockStandalone::g_logMutex);
    std::filesystem::path path(DynamicDockStandalone::GetStoragePathValue() + L"\\dynamic-island.log");
    std::error_code ec;
    std::filesystem::create_directories(path.parent_path(), ec);
    std::wofstream file(path, std::ios::app);
    if (file) file << buffer << L"\n";
}
