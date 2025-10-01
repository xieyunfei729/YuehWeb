// 键码标签映射
const keycodeLabels = {
    // 基本键码
    "KC_NO": " ",
    "KC_TRNS": " ",
    "KC_A": "A",
    "KC_B": "B",
    "KC_C": "C",
    "KC_D": "D",
    "KC_E": "E",
    "KC_F": "F",
    "KC_G": "G",
    "KC_H": "H",
    "KC_I": "I",
    "KC_J": "J",
    "KC_K": "K",
    "KC_L": "L",
    "KC_M": "M",
    "KC_N": "N",
    "KC_O": "O",
    "KC_P": "P",
    "KC_Q": "Q",
    "KC_R": "R",
    "KC_S": "S",
    "KC_T": "T",
    "KC_U": "U",
    "KC_V": "V",
    "KC_W": "W",
    "KC_X": "X",
    "KC_Y": "Y",
    "KC_Z": "Z",
    "KC_1": "1\n!",
    "KC_2": "2\n@",
    "KC_3": "3\n#",
    "KC_4": "4\n$",
    "KC_5": "5\n%",
    "KC_6": "6\n^",
    "KC_7": "7\n&",
    "KC_8": "8\n*",
    "KC_9": "9\n(",
    "KC_0": "0\n)",
    "KC_ENTER": "Enter",
    "KC_ESCAPE": "Esc",
    "KC_BSPACE": "←Back",
    "KC_TAB": "Tab",
    "KC_SPACE": "Space",
    "KC_MINUS": "-\n_",
    "KC_EQUAL": "=\n+",
    "KC_LBRACKET": "[\n{",
    "KC_RBRACKET": "]\n}",
    "KC_BSLASH": "\\\n\|",
    "KC_SCOLON": ";\n:",
    "KC_QUOTE": "'\n\"",
    "KC_GRAVE": "`\n~",
    "KC_COMMA": ",\n<",
    "KC_DOT": ".\n>",
    "KC_SLASH": "/\n?",
    "KC_CAPSLOCK": "Caps\nLock",
    "KC_F1": "F1",
    "KC_F2": "F2",
    "KC_F3": "F3",
    "KC_F4": "F4",
    "KC_F5": "F5",
    "KC_F6": "F6",
    "KC_F7": "F7",
    "KC_F8": "F8",
    "KC_F9": "F9",
    "KC_F10": "F10",
    "KC_F11": "F11",
    "KC_F12": "F12",
    
    // 数字键盘
    "KC_NUMLOCK": "Num\nLock",
    "KC_KP_SLASH": "/",
    "KC_KP_ASTERISK": "*",
    "KC_KP_MINUS": "-",
    "KC_KP_PLUS": "+",
    "KC_KP_ENTER": "Num\nEnter",
    "KC_KP_1": "1",
    "KC_KP_2": "2",
    "KC_KP_3": "3",
    "KC_KP_4": "4",
    "KC_KP_5": "5",
    "KC_KP_6": "6",
    "KC_KP_7": "7",
    "KC_KP_8": "8",
    "KC_KP_9": "9",
    "KC_KP_0": "0",
    "KC_KP_DOT": ".",
    "KC_KP_EQUAL": "=",
    "KC_KP_COMMA": ",",
    
    // 导航键
    "KC_PSCREEN": "Print\nScreen",
    "KC_SCROLLLOCK": "Scroll\nLock",
    "KC_PAUSE": "Pause",
    "KC_INSERT": "Insert",
    "KC_HOME": "Home",
    "KC_PGUP": "PaUp",
    "KC_DELETE": "Del",
    "KC_END": "End",
    "KC_PGDOWN": "PaDn",
    "KC_RIGHT": "→",
    "KC_LEFT": "←",
    "KC_DOWN": "↓",
    "KC_UP": "↑",
    
    // 功能键
    "KC_Menu": "Menu",
    "KC_APPLICATION": "Menu",
    "KC_LCTRL": "LCtrl",
    "KC_LSHIFT": "LShift",
    "KC_LALT": "LAlt",
    "KC_LGUI": "LGui",
    "KC_RCTRL": "RCtrl",
    "KC_RSHIFT": "RShift",
    "KC_RALT": "RAlt",
    "KC_RGUI": "RGui",
    
    // 特殊键码
    "KC_COPY": "Copy\n(win)",
    "KC_PSTE": "Paste\n(win)",
    "KC_CUT": "Cut\n(win)",
    "KC_SLCT": "Select\nAll(win)",
    "KC_UNDO": "Undo\n(win)",
    "KC_FIND": "Find\n(win)",
    "KC_SAVE": "Save\n(win)",
    "KC_COPY_MAC": "Copy\n(mac)",
    "KC_PSTE_MAC": "Paste\n(mac)",
    "KC_CUT_MAC": "Cut\n(mac)",
    "KC_SLCT_MAC": "Select\nAll(mac)",
    "KC_UNDO_MAC": "Undo\n(mac)",
    "KC_FIND_MAC": "Find\n(mac)",
    "KC_SAVE_MAC": "Save\n(mac)",
    "KC_BRIU": "Bright\nUp",
    "KC_BRID": "Bright\nDown",
    "RESET": "Reset",
    
    // 媒体键
    "KC_MPRV": "Prev",
    "KC_MNXT": "Next",
    "KC_MUTE": "Mute",
    "KC_VOLD": "Vol -",
    "KC_VOLU": "Vol +",
    "KC_MSTP": "Stop",
    "KC_MPLY": "Play",
    
    // RGB控制
    "RGB_TOG": "RGB\nON/OFF",
    "RGB_MOD": "Mode\n+",
    "RGB_RMOD": "Mode\n-",
    "RGB_HUI": "Hue\n+",
    "RGB_HUD": "Hue\n-",
    "RGB_SAI": "Sat\n+",
    "RGB_SAD": "Sat\n-",
    "RGB_VAI": "VA\n+",
    "RGB_VAD": "VA\n-",
    "RGB_SPI": "Speed\n+",
    "RGB_SPD": "Speed\n-",
    
    // 层键码
    "MO": "Fn", // 瞬时层
    "TO": "NL", // 切换到层
    "DF": "DF", // 设置默认层
    "TG": "TG", // 切换层
    "TT": "TT", // 层轻触切换
    "OSL": "OSL", // 单次层
    "LT": "LT", // 层轻触
    "OSM": "OSM", // 单次修饰键
    
    // 其他常用键码
    "KC_GESC": "~\nEsc",
    "KC_LSPO": "LS\n(",
    "KC_RSPC": "RS\n)",
    "KC_LCPO": "LC\n(",
    "KC_RCPC": "RC\n)",
    "KC_LAPO": "LA\n(",
    "KC_RAPC": "RA\n)",
    "KC_SFTENT": "RS\nEnter",
    "DYN_REC_START1": "DM1\nRec",
    "DYN_REC_START2": "DM2\nRec",
    "DYN_REC_STOP": "DM Rec\nStop",
    "DYN_MACRO_PLAY1": "DM1\nPlay",
    "DYN_MACRO_PLAY2": "DM2\nPlay",
    "MAGIC_SWAP_CONTROL_CAPSLOCK": "Swap\nCtrl\nCaps",
    "MAGIC_UNSWAP_CONTROL_CAPSLOCK": "Unswap\nCtrl\nCaps",
    "MAGIC_CAPSLOCK_TO_CONTROL": "Caps\nto\nCtrl",
    "MAGIC_UNCAPSLOCK_TO_CONTROL": "Caps\nnot to\nCtrl",
    "AU_ON": "Audio\nON",
    "AU_OFF": "Audio\nOFF",
    "AU_TOG": "Audio\nToggle",
    "CLICKY_TOGGLE": "Clicky\nToggle",
    "MU_ON": "Music\nOn",
    "MU_OFF": "Music\nOff",
    "MU_TOG": "Music\nToggle",
    "HPT_ON": "Haptic\nOn",
    "HPT_OFF": "Haptic\nOff",
    "HPT_TOG": "Haptic\nToggle",
    "KC_ASDN": "Auto-\nshift\nDown",
    "KC_ASUP": "Auto-\nshift\nUp",
    "CMB_ON": "Combo\nOn",
    "CMB_OFF": "Combo\nOff",
    "CMB_TOG": "Combo\nToggle",
    "BL_TOGG": "BL\nToggle",
    "BL_STEP": "BL\nCycle",
    "BL_BRTG": "BL\nBreath",
    "BL_ON": "BL On",
    "BL_OFF": "BL Off",
    "BL_INC": "BL +",
    "BL_DEC": "BL -",

    "KC_MS_U": "Cursor\nUp",
    "KC_MS_D": "Cursor\nDown",
    "KC_MS_L": "Cursor\nLeft",
    "KC_MS_R": "Cursor\nRight",
    "KC_BTN1": "Button\nLeft",
    "KC_BTN2": "Button\nRight",
    "KC_BTN3": "Button\nMiddle",
    "KC_BTN4": "Button\nSide1", 
    "KC_BTN5": "Button\nSide2", 
    "KC_WH_U": "Wheel\nUp",
    "KC_WH_D": "Wheel\nDown",
    "KC_WH_L": "Wheel\nLeft",
    "KC_WH_R": "Wheel\nRight",
    "KC_ACL0": "DPI\n0",
    "KC_ACL1": "DPI\n1",
    "KC_ACL2": "DPI\n2",
    
    // 默认标签
    "DEFAULT": "??"
};

// 获取键码的显示标签
export function getKeycodeLabel(keyName) {
    if (!keyName) return keycodeLabels.DEFAULT;
    
    // 处理带参数的键码（如 MO(0), LT0(kc)）
    if (keyName.includes('(')) {
        const baseName = keyName.split('(')[0];
        const params = keyName.match(/\(([^)]+)\)/)?.[1] || "";
        
        // 特殊处理层键码
        if (baseName === "MO" || baseName === "TO" || baseName === "DF" || 
            baseName === "TG" || baseName === "TT" || baseName === "OSL") {
            const result = `${keycodeLabels[baseName] || baseName}${params}`;
            if (params.startsWith('(') && params.endsWith(')')) {
                return result;
            } else {
                return result.replace(/\d+$/, '');
            }
        }
        
        // 处理层轻触键码（如 LT0）
        if (baseName.startsWith("LT") && !isNaN(parseInt(baseName.substring(2)))) {
            const layerNum = baseName.substring(2);
            return `LT${layerNum}`;
        }
        
        // 处理其他带参数的键码
        return `${keycodeLabels[baseName] || baseName}(${params})`;
    }
    
    // 处理不带参数的键码
    return keycodeLabels[keyName] || keyName;
}

// 获取简化的键码名称（用于显示）
export function getSimpleKeyName(keyName) {
    return getKeycodeLabel(keyName);
}

// 导出映射表
export default keycodeLabels;