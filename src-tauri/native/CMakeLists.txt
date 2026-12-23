cmake_minimum_required(VERSION 3.24)
project(DynamicDockIsland LANGUAGES CXX)

add_executable(dynamic-island-native WIN32
    dynamic_island.cpp
)

target_compile_features(dynamic-island-native PRIVATE cxx_std_20)
target_compile_definitions(dynamic-island-native PRIVATE
    UNICODE
    _UNICODE
    WIN32_LEAN_AND_MEAN
    _WIN32_WINNT=0x0A00
    WINVER=0x0A00
)
target_compile_options(dynamic-island-native PRIVATE
    /utf-8
    /EHsc
    /permissive-
    /Zc:__cplusplus
)

target_link_libraries(dynamic-island-native PRIVATE
    ole32
    oleaut32
    advapi32
    shcore
    d2d1
    dwrite
    dwmapi
    gdi32
    user32
    shell32
    shlwapi
    runtimeobject
    windowscodecs
    setupapi
    winhttp
    pdh
    winmm
    crypt32
    ws2_32
    iphlpapi
    version
    propsys
    wbemuuid
)

set_target_properties(dynamic-island-native PROPERTIES
    OUTPUT_NAME "dynamic-island-native"
    RUNTIME_OUTPUT_DIRECTORY "${CMAKE_CURRENT_SOURCE_DIR}"
    RUNTIME_OUTPUT_DIRECTORY_RELEASE "${CMAKE_CURRENT_SOURCE_DIR}"
    RUNTIME_OUTPUT_DIRECTORY_DEBUG "${CMAKE_CURRENT_SOURCE_DIR}"
    RUNTIME_OUTPUT_DIRECTORY_RELWITHDEBINFO "${CMAKE_CURRENT_SOURCE_DIR}"
    RUNTIME_OUTPUT_DIRECTORY_MINSIZEREL "${CMAKE_CURRENT_SOURCE_DIR}"
)
