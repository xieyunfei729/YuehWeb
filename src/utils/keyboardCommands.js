// keyboardCommands.js

// 核心命令定义
const commandDefinitions = {
  INIT: '0100000000000000000000000000000000000000000000000000000000000000',
  TEXT: 'fe01000000000000000000000000000000000000000000000000000000000000',
  // Vial协议命令
  VIAL_PREFIX: 'fe',
  VIAL_GET_KEYBOARD_ID: '00',
  VIAL_GET_SIZE: '01',
  VIAL_GET_DEFINITION: '02',
};

// 动态命令生成器
const CommandGenerator = {
  /**
   * 生成Vial协议命令
   * @param {string} subCommand 子命令 (VIAL_GET_KEYBOARD_ID, VIAL_GET_SIZE, etc.)
   * @param {number} [blockIndex=0] 分块索引 (仅用于VIAL_GET_DEFINITION)
   * @returns {Uint8Array} 命令字节数组
   */
  vialCommand(subCommand, blockIndex = 0) {
    const bytes = new Uint8Array(32);
    bytes[0] = parseInt(commandDefinitions.VIAL_PREFIX, 16); // 0xFE
    
    // 设置子命令
    bytes[1] = parseInt(subCommand, 16);
    
    // 对于GET_DEFINITION命令，设置分块索引
    if (subCommand === commandDefinitions.VIAL_GET_DEFINITION) {
      // 小端序32位整数
      bytes[2] = blockIndex & 0xFF;
      bytes[3] = (blockIndex >> 8) & 0xFF;
      bytes[4] = (blockIndex >> 16) & 0xFF;
      bytes[5] = (blockIndex >> 24) & 0xFF;
    }
    
    return bytes;
  },

  /**
   * 将十六进制字符串转换为字节数组
   * @param {string} hexString 十六进制字符串
   * @returns {Uint8Array} 字节数组
   */
  hexToBytes(hexString) {
    const bytes = new Uint8Array(32);
    hexString = hexString.replace(/\s/g, '');
    
    for (let i = 0; i < 32; i++) {
      const byteValue = parseInt(hexString.substr(i * 2, 2), 16);
      bytes[i] = isNaN(byteValue) ? 0 : byteValue;
    }
    
    return bytes;
  }
};

// 静态命令访问器
const KeyboardCommands = {
  VIAL_GET_KEYBOARD_ID: CommandGenerator.vialCommand(commandDefinitions.VIAL_GET_KEYBOARD_ID),
  VIAL_GET_SIZE: CommandGenerator.vialCommand(commandDefinitions.VIAL_GET_SIZE),
  VIAL_GET_DEFINITION: (blockIndex) => 
    CommandGenerator.vialCommand(commandDefinitions.VIAL_GET_DEFINITION, blockIndex),
  TEXT: CommandGenerator.hexToBytes(commandDefinitions.TEXT)
};

export { KeyboardCommands, CommandGenerator };