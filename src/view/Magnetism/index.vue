<template>
  <div class="keyboard-tester" tabindex="0">
    <div class="under">
      <div class="nav">
        <span>层数</span>
        <el-select v-model="tier" placeholder="Select" class="nav_Select">
          <el-option
            v-for="item in maxtier"
            :key="item-1"
            :label="item-1"
            :value="item-1"
          />
        </el-select>        
      </div>
      <div class="keyboard-container">
        <div v-for="(row, rowIndex) in keyboardLayout" :key="rowIndex" class="keyboard-row">
          <div 
            v-for="(key, keyIndex) in row" 
            :key="`${rowIndex}-${keyIndex}`"
            :class="['key', { 
              active: pressedKeys.has(key.code), 
              empty: key.empty,
              'circle-key': key.isCircle,
              axisSelected: key.selected,
              calibrated: isCalibrated(key),
              calibrating: isKeyCalibrating(key)
            }]"
            @mousedown="key.type === 'key' && toggleKeyboardKey(key, $event)"
            :style="{
              width: key.width + 'px',
              height: key.height + 'px',
              '--row-span': key.isTall ? 2 : 1,
              'background-color': getKeyColor(key),
              'margin-left': key.marginLeft + 'px',
              'margin-right': '4px',
              'margin-top': key.marginTop + 'px'
            }"
            draggable="true"
            @dragstart="handleDragStart($event, key)"
            @dragend="handleDragEnd"
          >
            <div v-if="key.type === 'key'" class="key-label">
              <template v-if="key.isCircle && key.values[tier] && typeof key.values[tier] === 'object'">
                <div class="key-direction">{{ key.values[tier].icon }}</div>
                <div class="key-value">{{ key.values[tier].label }}</div>
              </template>
              <template v-else>
                <template v-if="activeTab === 'performance'">
                  <div class="key-value">{{ key.values[tier] }}</div>
                  <div v-if="adParams[key.code]" class="key-params">
                    <template v-if="adParams[key.code].rtmode === 0">
                      <div class="single-param top-center"> {{ adParams[key.code].norm_press_distance }}</div>
                    </template>
                    <template v-else-if="adParams[key.code].rtmode === 1">
                      <div class="multi-param top-left"> {{ adParams[key.code].norm_press_distance }}</div>
                      <div class="multi-param top-right"> {{ adParams[key.code].dead_zone_bottom }}</div>
                      <div class="multi-param bottom-left"> {{ adParams[key.code].SEN_PRESS }}</div>
                      <div class="multi-param bottom-right"> {{ adParams[key.code].SEN_RETURN }}</div>
                    </template>
                  </div>
                </template>
                <template v-else-if="activeTab === 'calibration'">
                  <div v-if="calibrationData[key.code]" class="calibration-params">
                    <div class="calibration-top">{{ calibrationData[key.code].val1 }}</div>
                    <div class="key-value">{{ key.values[tier] }}</div>
                    <div class="calibration-bottom">{{ calibrationData[key.code].val2 }}</div>
                  </div>
                  <div v-else  class="calibration-params">
                    <div class="key-value">{{ key.values[tier] }}</div>
                  </div>
                </template>

                <template v-else-if="activeTab === 'dks'" >
                  <div  class="calibration-params" @click.stop="handleDksKeyClick(key)">
                    <div class="key-value">{{ key.values[tier] }}</div>
                    <div v-if="dksStatus[key.code] === 1 && tierDKS[key.code] == tier " class="dks-indicator">DKS1</div>
                    <div v-if="dksStatus[key.code] === 2 && tierDKS[key.code] == tier " class="dks-indicator">DKS2</div>
                  </div>
                </template>

                <template v-else-if="activeTab === 'socd'" >
                    <div class="calibration-params" @click.stop="handleSocdKeyClick(key)">
                        <div class="key-value">{{ key.values[tier] }}</div>
                        <div v-if="socdStatus[key.code] === 1 && tierSOCD[key.code] == tier" 
                            :class="['dks-indicator', { highlighted: isSocdKeyHighlighted(key) }]">SOCD1</div>
                        <div v-if="socdStatus[key.code] === 2 && tierSOCD[key.code] == tier" 
                            :class="['dks-indicator', { highlighted: isSocdKeyHighlighted(key) }]">SOCD2</div>
                    </div>
                </template>
                <template v-else-if="activeTab === 'mt'">
                  <div  class="calibration-params" @click.stop="handleMtKeyClick(key)">
                    <div class="key-value">{{ key.values[tier] }}</div>
                    <div v-if="mtStatus[key.code] === 1 && tierMT[key.code] == tier" class="dks-indicator">MT1</div>
                    <div v-if="mtStatus[key.code] === 2 && tierMT[key.code] == tier" class="dks-indicator">MT2</div>
                  </div>
                </template>
                <template v-else-if="activeTab === 'tgl'" >
                  <div class="calibration-params" @click.stop="handleTglKeyClick(key)">
                    <div class="key-value">{{ key.values[tier] }}</div>
                    <div v-if="tglStatus[key.code] === 1 && tierTGL[key.code] == tier" class="dks-indicator">TGL1</div>
                    <div v-if="tglStatus[key.code] === 2 && tierTGL[key.code] == tier" class="dks-indicator">TGL2</div>
                  </div>
                </template>
                <template v-else-if="activeTab === 'rs'" >
                  <div class="calibration-params" @click.stop="handleRsKeyClick(key)">
                    <div class="key-value">{{ key.values[tier] }}</div>
                    <div v-if="rsStatus[key.code] === 1 && tierRS[key.code] == tier" class="dks-indicator">RS1</div>
                    <div v-if="rsStatus[key.code] === 2 && tierRS[key.code] == tier" class="dks-indicator">RS2</div>
                  </div>
                </template>
                <template v-else>
                  <div class="key-value">{{ key.values[tier] }}</div>
                </template>
              </template>
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <div class="status">
      <div class="tab-buttons">
        <button v-for="tab in tabs" 
                :key="tab.id" 
                :class="{ active: activeTab === tab.id }"
                @click="changeactiveTab( tab.id)">
          {{ tab.label }}
        </button>
      </div>
      <div class="tab-content">
        <div v-if="activeTab === 'switch'">
          <div class="switch-content">
          <!-- 左侧按钮组 -->
          <div class="button-group">
            <button class="axis-button" @click="selectWASD">选择WASD</button>
            <button class="axis-button" @click="selectAll">全选</button>
            <button class="axis-button" @click="deselectAll">全不选</button>
            <button class="axis-button save-button" @click="saveChanges">保存更改</button>
          </div>
          <!-- 右侧轴体选择 -->
          <div class="axis-selection">
            <h3>选择轴体类型</h3>
            <div class="axis-options">
              <div v-if="axisTypes.length === 0" class="loading-axis">
                未查询到轴体类型，请刷新重试...
              </div>
              <div 
                v-for="axis in axisTypes" 
                :key="axis.id"
                :class="['axis-option', { selected: selectedAxis === axis.id }]"
                @click="selectAxis(axis.id)"
              >
                <div class="axis-color" :style="{ backgroundColor: axis.color }"></div>
                <div class="axis-name">{{ axis.name }}</div>
              </div>
              </div>
            </div>
          </div>
        </div>
        <div v-if="activeTab === 'calibration'">
          <div class="axis-selection">
            <h3>选择轴体类型</h3>
            <pre>校准步骤：
1.需校准操作请先点击【开始校准】按钮，等待约5S
2.对需校准的按键以平时正常的按键力度按到底部并进行轻微按键晃动并等待，直到按键显示绿色时说明校准成功再抬起
3.对需要校准的按键全部校准OK后点击【保存校准】
惫注：
1.若按校准步骤2未校准成功的按键，可逐步增加按压力度并进行按键晃动并保持一直按着键，直到按键变绿色校准成功。
2.手指保持按键的时间越长，按键的底部数据变化越小时，校准效果越好。</pre>
          </div>
          <button        
            class="calibration-button" 
            :class="{
              'start-calibration': !isCalibrating,
              'save-calibration': isCalibrating}"
            @click="saveChanges"
          >
            {{ isCalibrating  ? '保存校准' : '开始校准' }}
          </button>
          <div v-if="isCalibrating" class="calibration-progress">
            校准进行中... 请按键进行校准
          </div>
        </div>
        <div v-if="activeTab === 'performance'">
          <div class="switch-content">
            <!-- 左侧按钮组 -->
            <div class="button-group">
              <button class="axis-button" @click="selectWASD">选择WASD</button>
              <button class="axis-button" @click="selectAll">全选</button>
              <button class="axis-button" @click="deselectAll">全不选</button>
              <button class="axis-button save-button" @click="saveChanges">保存更改</button>
            </div>
            <!-- 右侧轴体选择 -->
            <div class="axiser-selection">
              <div class="selection1">
                <h3>设置触发键程(单位:mm)</h3>
                <pre>
      非RT模式:等同于传统键盘的触发位置点
      RT模式:代表顶部死区
                </pre>
                <div class="selection2">
                  <img src="@/assets/img/image.png" alt=""/>
                  <label>触发键程: {{ -triggerDistance }}</label>
                  <div class="your-slider-container"> 
                    <el-slider 
                      v-model=triggerDistance
                      vertical 
                      :show-tooltip="false"
                      height="120px"
                      :min="-maxtriggerDistance" 
                      :max="-0.1" 
                      :step="0.05"
                    />
                  </div>
                </div>
              </div>
              <div class="selection1">
                <h3>快速触发（单位:mm）</h3>
                <span>按下灵敏度: {{ pressSensitivity }}</span>
                <el-slider 
                  v-model="pressSensitivity" 
                  :min="isFineStepMode ? 0.005 : 0.01" 
                  :max="1" 
                  :show-tooltip="false"
                  :step="isFineStepMode ? 0.005 : 0.01"
                  :disabled="!enableRT"
                />
                <span>抬起灵敏度: {{ returnSensitivity }}</span>
                <el-slider 
                  v-model="returnSensitivity" 
                  :min="isFineStepMode ? 0.005 : 0.01" 
                  :max="1" 
                  :step="isFineStepMode ? 0.005 : 0.01"
                  :show-tooltip="false"
                  :disabled="!enableRT"
                />
              </div>
              <div class="selection1">
                <div class="switchselect" style="display: flex; align-items: center;">
                  <div style="display: flex; align-items: center;">
                    <span style="margin-right: 15px;">RT模式</span>
                    <el-switch v-model="enableRT" @change="handleRTModeChange" active-color="#13ce66" inactive-color="#ff4949" />
                  </div>
                  <div style="margin-left: 40px; display: flex; align-items: center;">
                    <span style="margin-right: 15px; ">0.005步进模式</span>
                    <el-switch v-model="isFineStepMode" @change="handleisFineStepMode" active-color="#13ce66" inactive-color="#ff4949" />
                  </div>
                </div>
                <h3>死区设置(单位:mm)</h3>
                <pre>
      顶部死区是为了减少误触，
      底部死区是为了减少断触底部死区
                </pre>
                <div class="selection2">
                  <el-slider 
                    v-model="deadZoneBottom" 
                    vertical 
                    height="120px"
                    :show-tooltip="false" 
                    :min="0" 
                    :max="1" 
                    :step="isFineStepMode ? 0.005 : 0.01"
                    :disabled="!enableRT"
                  />
                  <label>底部死区: {{ deadZoneBottom }}</label>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div v-if="activeTab === 'dks'">
          <div class="switch-content">
            <div class="left-cavnos">
              <div class="dks-k_rc-container">
                <div class="concave-k_rc-container">
                  <div class="bgpage"></div>
                  <svg class="concave-lines-layer" ref="concaveLinesLayer">
                    <line 
                      v-for="(line, index) in concaveLines" 
                      :key="'cline-'+index"
                      :x1="line.x1" 
                      :y1="line.y1" 
                      :x2="line.x2" 
                      :y2="line.y2"
                      :class="'line-color-' + line.colorIndex"
                      stroke-linecap="round"
                    />
                  </svg>
                  <div class="concave-points-container">
                    <div 
                      style="margin-top: 20px; margin-left: 80px;"
                      :class="['concave-point', 'point-top-left', { 'active': isPointActive(0) }]"
                    >
                      <div class="point-circle" 
                        @mousedown="startConcaveDrawing($event, 0)"
                        @drop="onConcaveDrop($event, 0)"
                        @dragover.prevent
                        @mouseup="stopDrawing"
                      :style="{ backgroundColor: getCircleColor(0) }">
                        <div v-if="selectedKey[0].value" class="key-value-display">
                          {{ selectedKey[0].value }}
                        </div>
                        <div v-if="selectedKey[0].value" class="remove-btn" @click.stop="removeSelectedKey(0)">
                          ×
                        </div>
                      </div>
                      <div class="point-label" style="margin-top: -30px; margin-left: -90px;">↓ 0.4mm</div>
                    </div>
                    <div 
                      style="margin-bottom: 70px; margin-left: 80px;"
                      :class="['concave-point', 'point-bottom-left', { 'active': isPointActive(1) }]"
                    >
                      <div class="point-circle"
                        @mousedown="startConcaveDrawing($event, 1)"
                        @drop="onConcaveDrop($event, 1)"
                        @dragover.prevent
                        @mouseup="stopDrawing"
                      :style="{ backgroundColor: getCircleColor(1) }">
                        <div v-if="selectedKey[1].value" class="key-value-display">
                          {{ selectedKey[1].value }}
                        </div>
                        <div v-if="selectedKey[1].value" class="remove-btn" @click.stop="removeSelectedKey(1)">
                          ×
                        </div>
                      </div>
                      <div class="point-label" style="margin-top: -30px; margin-left: -90px;">↓ 2.9mm</div>
                    </div>
                    <div 
                      style="margin-bottom: 70px; margin-right: 30px;"
                      :class="['concave-point', 'point-bottom-right', { 'active': isPointActive(2) }]"
                    >
                      <div class="point-circle"
                        @mousedown="startConcaveDrawing($event, 2)"
                        @drop="onConcaveDrop($event, 2)"
                        @dragover.prevent
                        @mouseup="stopDrawing"
                      :style="{ backgroundColor: getCircleColor(2) }">
                        <div v-if="selectedKey[2].value" class="key-value-display">
                          {{ selectedKey[2].value }}
                        </div>
                        <div v-if="selectedKey[2].value" class="remove-btn" @click.stop="removeSelectedKey(2)">
                          ×
                        </div>
                      </div>
                      <div class="point-label" style="margin-top: -30px; margin-left: 100px;">↑ 2.9mm</div>
                    </div>
                    <div 
                      style="margin-top: 20px; margin-right: 30px;"
                      :class="['concave-point', 'point-top-right', { 'active': isPointActive(3) }]"
                    >
                      <div class="point-circle"
                          @mousedown="startConcaveDrawing($event, 3)"
                          @drop="onConcaveDrop($event, 3)"
                          @dragover.prevent
                          @mouseup="stopDrawing" :style="{ backgroundColor: getCircleColor(3) }">
                        <div v-if="selectedKey[3].value" class="key-value-display">
                          {{ selectedKey[3].value }}
                        </div>
                        <div v-if="selectedKey[3].value" class="remove-btn" @click.stop="removeSelectedKey(3)">
                          ×
                        </div>
                      </div>
                      <div class="point-label" style="margin-top: -30px; margin-left: 100px;">↑ 0.4mm</div>
                    </div>
                  </div>
              </div>
            </div>
            <div class="k_rc-controls">
              <button class="k_rc-btn" @click="clearAll">清除所有</button>
              <button class="k_rc-btn save-btn" @click="applyDks">生效dks</button>
              <button class="k_rc-btn save-btn" @click="clearMatrix">清除dks</button>
            </div>
          </div>
              <div class="axis-selection">
                <div class="dks-keyboard-popup">
                  <div class="status">
                    <div class="keyboard-display">
                      <div v-for="(row, rowIndex) in displayKeyboardLayout" 
                          :key="'display-'+rowIndex" 
                          class="keyboard-row_under">
                        <div 
                          v-for="(key, keyIndex) in row" 
                          :key="'display-'+rowIndex+'-'+keyIndex"
                          :class="['key', { 
                            active: pressedKeysPopup.has(key.code), 
                            empty: key.type === 'empty',
                            tall: key.isTall,
                            selected: selectedKeys.some(k => k.k_rc.join(',') === key.k_rc.join(','))
                          }]"
                          @click="assignKeyToLeft(key)"
                          @mouseenter="highlightKey(key)"
                          @mouseleave="unhighlightKey(key)"
                          draggable="true"
                          @dragstart="handleDragStart($event, key)"
                          @dragend="handleDragEnd($event)"
                          :style="{
                            width: key.width + 'px',
                            height: key.isTall ? (baseKeyHeight_under * 2.25) + 'px' : baseKeyHeight_under + 'px',
                            'margin-left': key.marginLeft + 'px',
                          }"
                        >
                          <div v-if="key.type === 'key'" class="key-label">
                            <div class="key-value">{{ key.value }}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div v-if="activeTab === 'socd'">
            <div class="socd-container">
              <div class="socd-content">
                <div class="selected-keys">
                  <div class="key-text">
                    <span>键1</span>
                    <span style="margin-left: 110px;">键2</span>
                  </div>
                  <div class="key-pair">
                    <div 
                      class="key-display" 
                      :class="{ active: socdKeys[0], 'selecting': selectingSocdKeyIndex === 0 }"
                      @drop="onSocdDrop($event, 0)"
                      @dragover.prevent
                      @dragenter="onSocdDragEnter($event, 0)"
                      @dragleave="onSocdDragLeave($event, 0)"
                      @click="selectSocdKey(0)"
                    >
                      {{ socdKeys[0] ? socdKeys[0].value : '选择键1' }}
                      <span v-if="socdKeys[0]" class="remove-key" @click.stop="removeKey(0)">×</span>
                    </div>
                    <div class="connector">+</div>
                    <div 
                      class="key-display" 
                      :class="{ active: socdKeys[1], 'selecting': selectingSocdKeyIndex === 1 }"
                      @drop="onSocdDrop($event, 1)"
                      @dragover.prevent
                      @dragenter="onSocdDragEnter($event, 1)"
                      @dragleave="onSocdDragLeave($event, 1)"
                      @click="selectSocdKey(1)"
                    >
                      {{ socdKeys[1] ? socdKeys[1].value : '选择键2' }}
                      <span v-if="socdKeys[1]" class="remove-key" @click.stop="removeKey(1)">×</span>
                    </div>
                  </div>
                </div>
                <div class="mode-selection">
                  <label>模式：</label>
                  <el-select v-model="selectedSocdMode" placeholder="选择SOCD模式">
                    <el-option
                      v-for="mode in socdModes"
                      :key="mode.value"
                      :label="mode.label"
                      :value="mode.value"
                    />
                  </el-select>
                </div>
                <div class="actions">
                  <button class="btn apply" @click="applySocd">应用</button>
                  <button class="btn clear" @click="clearSocd">清除</button>
                </div>
              </div>
            </div>
          </div>
          <div v-if="activeTab === 'mt'">
            <div class="switch-content">
              <div class="socd-content">
                <div class="selected-keys">
                  <div class="key-text">
                    <span>单击</span>
                    <span style="margin-left: 110px;">长按</span>
                  </div>
                  <div class="key-pair">
                    <div 
                      class="key-display" 
                      :class="{ active: mtKeys[0], 'selecting': selectingMtKeyIndex === 0 }"
                      @drop="onMtDrop($event, 0)"
                      @dragover.prevent
                      @dragenter="onMtDragEnter($event, 0)"
                      @dragleave="onMtDragLeave($event, 0)"
                      @click="selectMtKey(0)"
                    >
                      {{ mtKeys[0] ? mtKeys[0].value : '选择单击键' }}
                      <span v-if="mtKeys[0]" class="remove-key" @click.stop="removeMtKey(0)">×</span>
                    </div>
                    <div class="connector">+</div>
                    <div 
                      class="key-display" 
                      :class="{ active: mtKeys[1], 'selecting': selectingMtKeyIndex === 1 }"
                      @drop="onMtDrop($event, 1)"
                      @dragover.prevent
                      @dragenter="onMtDragEnter($event, 1)"
                      @dragleave="onMtDragLeave($event, 1)"
                      @click="selectMtKey(1)"
                    >
                      {{ mtKeys[1] ? mtKeys[1].value : '选择长按键' }}
                      <span v-if="mtKeys[1]" class="remove-key" @click.stop="removeMtKey(1)">×</span>
                    </div>
                  </div>
                </div>
                <div class="selection3">
                  <span>长按时间：</span>
                  <el-slider 
                    v-model="timeMT" 
                    :min="1" 
                    :max="2000" 
                    :step="1"
                  />
                  <p>{{ timeMT + "ms" }}</p>
                </div>
                <span class="selection_text">单击为一种按键功能，长按为另一种按键功能</span>
                <div class="actions">
                  <button class="btn apply" @click="applyMt">应用</button>
                  <button class="btn clear" @click="clearMt">清除</button>
                </div>
              </div>
              <div class="axis-selection">
                <div class="dks-keyboard-popup">
                  <div class="status">
                    <div class="keyboard-display">
                      <div v-for="(row, rowIndex) in displayKeyboardLayout" 
                          :key="'display-'+rowIndex" 
                          class="keyboard-row_under">
                        <div 
                          v-for="(key, keyIndex) in row" 
                          :key="'display-'+rowIndex+'-'+keyIndex"
                          :class="['key', { 
                            active: pressedKeysPopup.has(key.code), 
                            empty: key.type === 'empty',
                            tall: key.isTall,
                            selected: selectedKeys.some(k => k.k_rc.join(',') === key.k_rc.join(','))
                          }]"
                          @click="assignKeyToMt(key)"
                          @mouseenter="highlightKey(key)"
                          @mouseleave="unhighlightKey(key)"
                          draggable="true"
                          @dragstart="handleDragStart($event, key)"
                          @dragend="handleDragEnd($event)"
                          :style="{
                            width: key.width + 'px',
                            height: key.isTall ? (baseKeyHeight_under * 2.25) + 'px' : baseKeyHeight_under + 'px',
                            'margin-left': key.marginLeft + 'px',
                          }"
                        >
                          <div v-if="key.type === 'key'" class="key-label">
                            <div class="key-value">{{ key.value }}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <!-- 在TGL部分的模板中添加事件处理 -->
          <div v-if="activeTab === 'tgl'">
            <div class="switch-content">
              <div class="socd-content">
                <div class="selected-keys">
                  <div class="key-text-tgl">
                    <span>持续触发</span>
                  </div>
                  <div class="key-pair">
                    <div 
                      class="key-display-tgl" 
                      :class="{ active: tglKeys[0], 'selecting': selectingTglKeyIndex === 0 }"
                      @drop="onTglDrop($event, 0)"
                      @dragover.prevent
                      @dragenter="onTglDragEnter($event, 0)"
                      @dragleave="onTglDragLeave($event, 0)"
                      @click="selectTglKey(0)"
                    >
                      {{ tglKeys[0] ? tglKeys[0].value : '选择按键' }}
                      <span v-if="tglKeys[0]" class="remove-key" @click.stop="removeTglKey(0)">×</span>
                    </div>
                  </div>
                </div>
                <div class="selection3">
                  <span>长按时间：</span>
                  <el-slider 
                    v-model="timeTGL" 
                    :min="1" 
                    :max="2000" 
                    :step="1"
                  />
                  <p>{{ timeTGL + "ms" }}</p>
                </div>
                <span class="selection_text">单击按键可开/关持续触发，长按则为持续触发直至按键抬起</span>
                <div class="actions">
                  <button class="btn apply" @click="applyTgl">应用</button>
                  <button class="btn clear" @click="clearTgl">清除</button>
                </div>
              </div>
              <div class="axis-selection">
                <div class="dks-keyboard-popup">
                  <div class="status">
                    <div class="keyboard-display">
                      <div v-for="(row, rowIndex) in displayKeyboardLayout" 
                          :key="'display-'+rowIndex" 
                          class="keyboard-row_under">
                        <div 
                          v-for="(key, keyIndex) in row" 
                          :key="'display-'+rowIndex+'-'+keyIndex"
                          :class="['key', { 
                            active: pressedKeysPopup.has(key.code), 
                            empty: key.type === 'empty',
                            tall: key.isTall,
                            selected: selectedKeys.some(k => k.k_rc.join(',') === key.k_rc.join(','))
                          }]"
                          @click="assignKeyToTgl(key)"
                          @mouseenter="highlightKey(key)"
                          @mouseleave="unhighlightKey(key)"
                          draggable="true"
                          @dragstart="handleDragStart($event, key)"
                          @dragend="handleDragEnd($event)"
                          :style="{
                            width: key.width + 'px',
                            height: key.isTall ? (baseKeyHeight_under * 2.25) + 'px' : baseKeyHeight_under + 'px',
                            'margin-left': key.marginLeft + 'px',
                          }"
                        >
                          <div v-if="key.type === 'key'" class="key-label">
                            <div class="key-value">{{ key.value }}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <!-- RS功能 -->
      <div v-if="activeTab === 'rs'">
        <div class="switch-content">
          <div class="socd-content">
            <div class="selected-keys">
              <div class="key-text">
                <span>键1</span>
                <span style="margin-left: 110px;">键2</span>
              </div>
              <div class="key-pair">
                <div 
                  class="key-display" 
                  :class="{ active: rsKeys[0], 'selecting': selectingRsKeyIndex === 0 }"
                  @drop="onRsDrop($event, 0)"
                  @dragover.prevent
                  @dragenter="onRsDragEnter($event, 0)"
                  @dragleave="onRsDragLeave($event, 0)"
                  @click="selectRsKey(0)"
                >
                  {{ rsKeys[0] ? rsKeys[0].value : '选择键1' }}
                  <span v-if="rsKeys[0]" class="remove-key" @click.stop="removeRsKey(0)">×</span>
                </div>
                <div class="connector">+</div>
                <div 
                  class="key-display" 
                  :class="{ active: rsKeys[1], 'selecting': selectingRsKeyIndex === 1 }"
                  @drop="onRsDrop($event, 1)"
                  @dragover.prevent
                  @dragenter="onRsDragEnter($event, 1)"
                  @dragleave="onRsDragLeave($event, 1)"
                  @click="selectRsKey(1)"
                >
                  {{ rsKeys[1] ? rsKeys[1].value : '选择键2' }}
                  <span v-if="rsKeys[1]" class="remove-key" @click.stop="removeRsKey(1)">×</span>
                </div>
                <div class="switchselect" style="display: flex; margin: 15px 0; align-items: center;">
                  <span style="margin-right: 15px;">快速触发</span>
                  <el-switch v-model="rsEnableRT" active-color="#13ce66" inactive-color="#ff4949" />
                </div>
              </div>
            </div>
            
            <!-- RS特有设置 -->
            <div class="rs-settings" style="margin: 20px 0;">
              <div class="selection3">
                <span>触发距离: {{ rsTriggerDistance }}mm</span>
                <el-slider 
                  v-model="rsTriggerDistance" 
                  :min="0.1" 
                  :max="3.3" 
                  :step="0.05"
                  style="width: 200px; margin-left: 20px;"
                />
              </div>
            </div>
            <div class="actions">
              <button class="btn apply" @click="applyRs">应用</button>
              <button class="btn clear" @click="clearRs">清除</button>
            </div>
          </div>
        </div>
      </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted,onUnmounted, computed , nextTick } from 'vue';
import useUserStore from '@/stores/useUserStore'
import { ElMessage } from 'element-plus';
import { getKeycodeLabel } from '@/utils/keycodes';
import { getKeycodeName } from '@/utils/keycodes_v6';
import { keyboardLayouts } from '@/utils/keyboard-k_pcb';

const useUserstore = useUserStore();
const isFetchingEncoder = ref(false);
const baseKeyWidth = 55;
const baseKeyHeight = 55;
const pressedKeys = ref(new Set());
const keyboardLayout = ref([]);
const tier = ref(0);
const maxtier = ref(0); 
const chunkSize = 28;
const isSettingFromKey = ref(false);
const adParams = computed(() => useUserstore.adParams);
const calibrationData = ref({});
const enableRT = ref(false);
const calibrationStatus = ref({});
const calibrationValues = ref({});
const isCalibrating = ref(false);

// 添加新的响应式变量
const triggerDistance = ref(0.1);
const maxtriggerDistance = ref(3.1);
const pressSensitivity = ref(0.01);
const returnSensitivity = ref(0.01);
const deadZoneBottom = ref(0);
const currentKey = ref(null);
const changenumber =  ref(false);
const isFineStepMode = ref(false); 

// 添加DKS相关的响应式变量
const currentDisplayLayout = ref('main');
const baseKeyWidth_under = 40;
const baseKeyHeight_under = 30;
const displayKeyboardLayout = ref([]);
const pressedKeysPopup = ref(new Set());
const selectedKeys = ref([]);
const selectedAxis = ref(0);
const tierDKS = ref({})

const encoderData = ref([]);
const encoderCount = ref(0);

const selectedKey = ref(Array(4).fill().map(() => ({ value: null, k_rc: null })));
const k_rcData = ref(Array(4).fill().map(() => Array(4).fill(false)));
const isDrawing = ref(false);
const startCell = ref(null);
const drawnLines = ref([]);
const activeLeftIndex = ref(null);
const highlightedKey = ref(null);
const dksStatus = ref({});
const selectedDksKey = ref(null);
const verticalLines = ref([]);
const isVerticalDrawing = ref(false);
const startSegment = ref(null);
const dksParams = ref({
  funcCode: 0x37,
  subCode: 0x37,
  dataType: 0x31,
  dataLength: 0x10,
  keyFlag: 0x7F,
  rowCol: 0,
  layer: 0,
  keycodes: [0, 0, 0, 0],
  stateBytes: new Array(12).fill(0)
});

const socdModes = ref([
  { value: 0x1, label: '后覆盖' },
  { value: 0x2, label: '键1优先' },
  { value: 0x3, label: '键2优先' },
  { value: 0x4, label: '相抵消' }
]);

// SOCD相关状态
const socdKeys = ref([null, null]);
const selectedSocdMode = ref(0x1);
const socdStatus = ref({});
const selectingSocdKeyIndex = ref(null);
const concaveLines = ref([]);
const isConcaveDrawing = ref(false);
const startConcavePoint = ref(null);
const countconve = ref([]);
const countsocd = ref([]);
const countmt = ref([]);
const counttgl = ref([]);
const countkey = ref([]);
const tierSOCD = ref({})

// 添加MT相关的响应式变量
const tierMT = ref([]);
const mtStatus = ref({});
const timeMT = ref(0);
const mtKeys = ref([null, null]);
const selectingMtKeyIndex = ref(null);
const selectedMtKey = ref(null);

// 添加TGL相关的响应式变量
const tierTGL = ref([]);
const tglStatus = ref({});
const timeTGL = ref(0);
const tglKeys = ref([null]);
const selectingTglKeyIndex = ref(null);
const selectedTglKey = ref(null);

// 添加RS相关的响应式变量
const rsKeys = ref([null, null]);
const rsStatus = ref({});
const tierRS = ref([]);
const rsTriggerDistance = ref(0.5);
const rsEnableRT = ref(false);
const selectingRsKeyIndex = ref(null);
const selectedRsKey = ref(null);
const countrs = ref([]);

const isFetchingAxes = ref(false);
let lastFetchTime = 0;
const FETCH_COOLDOWN = 3000;

const tabs = [
  { id: 'switch', label: '轴体' },
  { id: 'calibration', label: '按键校准' },
  { id: 'performance', label: '性能' },
  { id: 'dks', label: 'DKS' },
  { id: 'socd', label: 'SOCD' },
  { id: 'mt', label: 'MT' },
  { id: 'tgl', label: 'TGL' },
  { id: 'rs', label: 'RS' }
];
const activeTab = ref('switch');
const axisMapping = {
  0x11: { name: '佳达隆磁玉轴', color: '#00FF00', max: 3.2 },
  0x30: { name: '雷创蓝轴', color: '#00BFFF', max: 3.3 },
  0x31: { name: '雷创粉轴', color: '#FFB6C1', max: 3.3 },
  0x60: { name: 'YH星珀轴', color: '#B19CD9', max: 3.3 },
  0x61: { name: 'YH紫蕊轴', color: '#6A0DAD', max: 3.3 },
  0x62: { name: 'YH深海轴', color: '#00008B', max: 3.3 },
  0x63: { name: 'YH有声磁白轴', color: '#F5F5F5', max: 3.3 },
  0xF0: { name: 'YH紫轴', color: '#8A2BE2', max: 3.3 },
};
const axisDisplayOrder = [0x60, 0x63, 0x30, 0x31, 0x11, 0xF0];
const axisTypes = ref([]);

const maxRowWidth = computed(() => {
  let max = 0;
  keyboardLayout.value.forEach(row => {
    const rowWidth = row.reduce((sum, key) => {
      return sum + (key.marginLeft || 0) + key.width + 4;
    }, 0);
    if (rowWidth > max) max = rowWidth;
  });
  return max;
});

watch(() => useUserstore.keyboard, (newVal) => {
  if (newVal) {
    generateKeyboardLayout();  
    generateDisplayKeyboardLayout();
    fetchKeymapData();
  }
});

watch(() => useUserstore.hidDevice?.opened, (isOpened) => {
  if (isOpened && activeTab.value === 'switch') {
    fetchSupportedAxes(true);
  }
});

const selectAxis = (axisId) => {
  selectedAxis.value = axisId;
};

onMounted(async () => {
  if (useUserstore.keyboard) {
    generateKeyboardLayout();  
    generateDisplayKeyboardLayout();
    let retryCount = 0;
    const maxRetries = 3;
    await fetchKeymapData();
    await fetchAllEncoderData();
    while (retryCount < maxRetries) {
      await fetchSupportedAxes(true);
      if (axisTypes.value.length > 0) {
        break;
      }
      retryCount++;
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    await fetchAdParams();
  }
});

watch(tier, async () => {
  const k_layoutData = useUserstore.k_layoutData;
  if (k_layoutData && k_layoutData.length > 0) {
    const rows = useUserstore.keyboard.k_rc.rows;
    const cols = useUserstore.keyboard.k_rc.cols;
    
    keyboardLayout.value.forEach(row => {
      row.forEach(key => {
        if (key.type === 'key' && !key.isCircle) {
          const rowIndex = key.k_rc[0];
          const colIndex = key.k_rc[1];
          const keyIndex = rowIndex * cols + colIndex;
          const valueOffset = (tier.value * rows * cols * 2) + (keyIndex * 2);
          
          if (valueOffset + 1 < k_layoutData.length) {
            const lowByte = k_layoutData[valueOffset];
            const highByte = k_layoutData[valueOffset + 1];
            const keyValue = (lowByte << 8) | highByte;
            const keyName = getKeycodeName(keyValue);
            const keyLabel = getKeycodeLabel(keyName);
            
            if (!key.values) key.values = [];
            key.values[tier.value] = keyLabel;
          }
        }
      });
    });
  }
  if (encoderData.value.length > 0 && encoderData.value[tier.value]) {
    remapCircleKeyValues();
  } else {
    await fetchAllEncoderData();
  }
  keyboardLayout.value = [...keyboardLayout.value];
});

const changeinit = () => {
  if(changenumber.value)return;
  if (isSettingFromKey.value) {
    isSettingFromKey.value = false;
    return;
  }
  const selectedKeys = [];
    keyboardLayout.value.forEach(row => {
      row.forEach(key => {
        if (key.type === 'key' && key.selected) {
          selectedKeys.push(key);
        }
    });
  });
  selectedKeys.forEach(key => {
    const keyCode = key.code;
    const adParam = adParams.value[keyCode];
    if (adParam) {
      const selectedAxisObj = axisTypes.value.find(axis => axis.color === key.color);
      if(selectedAxisObj.max >= -triggerDistance.value){
        adParam.norm_press_distance = -triggerDistance.value;
      }else {
        adParam.norm_press_distance = selectedAxisObj.max
      }
      if (adParam.rtmode === 1) {
        adParam.SEN_PRESS = pressSensitivity.value;
        adParam.SEN_RETURN = returnSensitivity.value;
        adParam.dead_zone_bottom = deadZoneBottom.value;
      }
      useUserstore.updateAdParam(keyCode, adParam);
    }
  });
};

// 监听滚动条变化
watch([triggerDistance, pressSensitivity, returnSensitivity, deadZoneBottom], () => {
  changeinit();
});

// 监听RT模式开关
watch(enableRT, (newVal) => {
  if(changenumber.value)return;
  if (isSettingFromKey.value) {
    isSettingFromKey.value = false;
    return;
  }
  const selectedKeys = [];
  keyboardLayout.value.forEach(row => {
    row.forEach(key => {
      if (key.type === 'key' && key.selected) {
        selectedKeys.push(key);
      }
    });
  });
  selectedKeys.forEach(key => {
    const keyCode = key.code;
    const adParam = adParams.value[keyCode];
    if (adParam) {
      adParam.rtmode = newVal ? 1 : 0;
      if (newVal) {
        adParam.SEN_PRESS = pressSensitivity.value;
        adParam.SEN_RETURN = returnSensitivity.value;
        adParam.dead_zone_bottom = deadZoneBottom.value;
      }
      useUserstore.updateAdParam(keyCode, adParam);
    }
  });
});

const handleisFineStepMode = (newVal) => {
  if(!enableRT.value){
    ElMessage.warning('请先启动RT模式');
    isFineStepMode.value = false;
  }
  if(returnSensitivity.value === 0.01){  returnSensitivity.value = 0.005}
  if(pressSensitivity.value === 0.01){pressSensitivity.value = 0.005}
}

const handleRTModeChange = (newVal) => {
  isFineStepMode.value = false;
  isSettingFromKey.value = true;
  setTimeout(() => {
    isSettingFromKey.value = false;
  }, 10);
  const selectedKeys = [];
  keyboardLayout.value.forEach(row => {
    row.forEach(key => {
      if (key.type === 'key' && key.selected) {
        selectedKeys.push(key);
      }
    });
  });
  if (selectedKeys.length === 0) {
    ElMessage.warning('请至少选择一个按键');
    return;
  }
  selectedKeys.forEach(key => {
    const keyCode = key.code;
    const adParam = adParams.value[keyCode];
    if (adParam) {
      adParam.rtmode = newVal ? 1 : 0;
      if (newVal) {
        adParam.SEN_PRESS = pressSensitivity.value;
        adParam.SEN_RETURN = returnSensitivity.value;
        adParam.dead_zone_bottom = deadZoneBottom.value;
      }
      useUserstore.updateAdParam(keyCode, adParam);
    }
  });
  nextTick(() => {
    keyboardLayout.value = [...keyboardLayout.value];
    isSettingFromKey.value = false;
  });
};

const changeactiveTab = async (tab) => {
  activeTab.value = tab;
  deselectAll();
  calibrationStatus.value = {};
  calibrationData.value = {};
  dksStatus.value = {};
  socdStatus.value = {};
  
  if (tab === 'switch') {
    await fetchSupportedAxes(true);
    
    keyboardLayout.value = keyboardLayout.value.map(rowArr => {
      return rowArr.map(k => {
        if (k.type === 'key') {
          let foundColor = '#444';
          const axisInfo = useUserstore.getAxisForKey(k.k_rc[0], k.k_rc[1]);
          if (axisInfo && axisInfo.color) {
            foundColor = axisInfo.color;
          } else {
            const adParam = adParams.value[k.code];
            if (adParam && adParam.zhouti_color) {
              foundColor = adParam.zhouti_color;
            }
          }
          return {
            ...k,
            color: foundColor
          };
        }
        return k;
      });
    });
  }
  
  if (tab === 'dks') {
    if (encoderData.value.length === 0 || !encoderData.value[tier.value]) {
      await fetchAllEncoderData();
    } else {
      remapCircleKeyValues();
    }
    initDks();
    selectedDksKey.value = null;
    clearAll();
  }
  
  if (tab === 'socd') {
    initSocd();
  }
  if (tab === 'mt') {
    initMt();
  }
  if (tab === 'tgl') {
    initTgl();
  }
  if (tab === 'rs') {
    initRs();
  }
  
  keyboardLayout.value = [...keyboardLayout.value];
};

// 生成键盘布局
const generateKeyboardLayout = () => {
  encoderCount.value = 0;
  const layout = [];
  maxtier.value = useUserstore.maxtier;
  let keyIndex = 0;
  const keyboardData = useUserstore.keyboard;
  let absoluteYOffset = 0;
  let circleKeyCounter = 0;

  const circleKeysInfo = [];
  
  keyboardData.k_pcb?.k_layout.forEach((row, rowIndex) => {
    const newRow = [];
    let currentMarginLeft = 0;
    let currentYOffset = absoluteYOffset;
    let currentWidth = baseKeyWidth;
    let currentHeight = baseKeyHeight;

    const circlesInThisRow = [];
    
    row.forEach((item, colIndex) => {
      if (typeof item === 'object' && item.y !== undefined) {
        currentYOffset = item.y;
        absoluteYOffset = item.y;
      }
      
      if (typeof item === 'string') {
        const isCircle = item.includes('\n\n\n\n\n\n\n\n\nrot');
        
        let k_rc = item;
        if (item.includes('\n')) {
          k_rc = item.split('\n')[0];
        }
        
        const k_rcArray = k_rc.split(',').map(Number);
        
        const isTall = currentHeight > baseKeyHeight;
        
        if(isCircle) {
          encoderCount.value++;
          circleKeyCounter++;

          circleKeysInfo.push({
            row: k_rcArray[0],
            col: k_rcArray[1],
            displayRow: k_rcArray[0] + 100,
            displayCol: k_rcArray[1],
            index: circleKeyCounter,
            originalIndex: colIndex
          });

          circlesInThisRow.push({
            col: k_rcArray[1],
            originalIndex: colIndex
          });

          const circleRow = k_rcArray[0] + 100;
          const circleCol = k_rcArray[1];
          
          const uniqueId = `circle-${circleKeyCounter}-${k_rcArray[0]}-${k_rcArray[1]}`;
          
          newRow.push({
            type: 'key',
            code: uniqueId,
            k_rc: [circleRow, circleCol],
            originalMatrix: [k_rcArray[0], k_rcArray[1]],
            originalRow: k_rcArray[0],
            originalCol: k_rcArray[1],
            uniqueId: `circle-${circleKeyCounter}`,
            width: currentWidth,
            height: currentHeight,
            isTall: isTall,
            marginLeft: currentMarginLeft,
            marginTop: currentYOffset * baseKeyHeight,
            color: '#444',
            index: keyIndex++,
            values: [],
            isCircle: true,
            isBetweenCircles: false
          });
        } else {
          if(keyboardData.k_rc.rows == 5 && keyboardData.k_rc.cols == 5){
            if(rowIndex === 5){currentYOffset = -0.1}
            if(rowIndex === 3){currentYOffset = -0.55}
          }
          
          const uniqueId = `key-${k_rcArray[0]}-${k_rcArray[1]}`;
          
          newRow.push({
            type: 'key',
            code: uniqueId,
            k_rc: k_rcArray,
            originalMatrix: [...k_rcArray],
            uniqueId: null,
            width: currentWidth,
            height: currentHeight,
            isTall: isTall,
            marginLeft: currentMarginLeft,
            marginTop: currentYOffset * baseKeyHeight,
            color: '#444',
            index: keyIndex++,
            values: [],
            isCircle: false,
            isBetweenCircles: false,
            originalIndex: colIndex
          });
        }
        currentWidth = baseKeyWidth;
        currentHeight = baseKeyHeight;
        currentMarginLeft = 0;
      }
      
      if (typeof item === 'object') {
        if (item.x !== undefined) {
          currentMarginLeft = item.x * baseKeyWidth;
        }
        if (item.w !== undefined) {
          currentWidth = item.w * baseKeyWidth;
          if(item.w === 6.25 && keyboardData.k_rc.cols == 15)currentWidth = 6.55 * baseKeyWidth;
          if(item.w === 6.25 && keyboardData.k_rc.cols == 14)currentWidth = 6.65 * baseKeyWidth;
          if(item.w === 2.75)currentWidth = 2.85 * baseKeyWidth;
        }
        if (item.h !== undefined) {
          currentHeight = item.h * baseKeyHeight;
        }
      }
    });
    
    layout.push(newRow);
  });
  
  layout.forEach(rowArr => {
    const circleIndices = [];
    rowArr.forEach((key, idx) => {
      if (key.isCircle) {
        circleIndices.push(idx);
      }
    });
    
    for (let i = 0; i < circleIndices.length - 1; i++) {
      const leftCircleIdx = circleIndices[i];
      const rightCircleIdx = circleIndices[i + 1];
      for (let j = leftCircleIdx + 1; j < rightCircleIdx; j++) {
        const key = rowArr[j];
        if (key && !key.isCircle) {
          key.isBetweenCircles = true;
        }
      }
    }
  });
  
  keyboardLayout.value = layout;

  if (useUserstore.k_layoutData && useUserstore.k_layoutData.length > 0) {
    updateKeyValues();
  }
};

const fetchKeymapData = async () => {
  if (!useUserstore.hidDevice || !useUserstore.hidDevice.opened) {
    return;
  }
  
  const rows = useUserstore.keyboard.k_rc.rows;
  const cols = useUserstore.keyboard.k_rc.cols;
  const totalKeyBytes = rows * cols * maxtier.value * 2;
  
  try {
    const k_layoutData = new Uint8Array(totalKeyBytes);
    let offset = 0;
    
    while (offset < totalKeyBytes) {
      const currentChunkSize = Math.min(chunkSize, totalKeyBytes - offset);
      const command = new Uint8Array(32);
      command[0] = 0x12;
      command[1] = (offset >> 8) & 0xFF;
      command[2] = offset & 0xFF;
      command[3] = currentChunkSize;
      
      await useUserstore.hidDevice.sendReport(0x0, command);
      const response = await waitForDeviceResponse(2000);
      
      if (response && response.length >= 4 && 
          response[0] === 0x12 && 
          response[1] === command[1] && 
          response[2] === command[2] && 
          response[3] === command[3]) {
        
        const dataStart = 4;
        const dataEnd = dataStart + currentChunkSize;
        const responseData = response.slice(dataStart, dataEnd);
        k_layoutData.set(responseData, offset);
        offset += currentChunkSize;
      }
    }
    useUserstore.setKeymapData(k_layoutData);
    updateKeyValues();
    
  } catch (error) {
    // ElMessage.error(`获取键盘映射数据失败: ${error.message}`);
  }
};

// 从设备获取AD参数
const fetchAdParams = async () => {  
    const command = new Uint8Array(32);
    command[0] = 0x38;
    command[1] = 0x38;
    command[2] = 0x30;
    await useUserstore.hidDevice.sendReport(0x0, command);
    let adc_up_head = await waitForResponse();
    let try_count = 10;
    let e_flag = 0;
    while (try_count > 0) {
      if (adc_up_head && adc_up_head.length === 32 && 
          adc_up_head[0] === 0xAA && adc_up_head[1] === 0x55) {
        e_flag = 1;
      }
      if (e_flag) {
        break;
      }
      try_count--;
      adc_up_head = await waitForResponse();
    }
    let max_try = 10;
    let adc_param; 
    while (max_try > 0) {
      adc_param = await waitForResponse();  
      if (adc_param[0] === 0x28 && adc_param[1] === 0x01) {
        if (adc_param[2] === 0xFF) {
          const row_col = adc_param[3];
          const row = row_col >> 5;
          const col = row_col & 0x1F;
          const rtmode = adc_param[4];
          const dead_zone_bottom  = ((adc_param[8] << 8) | adc_param[7])/1000;
          const SEN_PRESS = ((adc_param[10] << 8) | adc_param[9])/1000;
          const SEN_RETURN = ((adc_param[12] << 8) | adc_param[11])/1000;  
          const norm_press_distance  = ((adc_param[6] << 8) | adc_param[5])/1000;
          const zhouti_type = adc_param[13];
          let zhouti_name = '未知轴体';
          let zhouti_color = '#FFFFFF';
          const axis = axisTypes.value.find(a => a.id === zhouti_type);
          if (axis) {
            zhouti_color = axis.color
          }
          const keyCode = `key-${row}-${col}`;
          useUserstore.updateAdParam(keyCode, {
            row, col, rtmode, norm_press_distance, 
            SEN_PRESS, SEN_RETURN,dead_zone_bottom,  zhouti_type, zhouti_name, zhouti_color,
            dead_zone_top: 0.1
          });
          keyboardLayout.value = keyboardLayout.value.map(rowArr => {
            return rowArr.map(k => {
              if (k.type === 'key' && k.k_rc[0] === row && k.k_rc[1] === col) {
                return {
                  ...k,
                  color: zhouti_color
                };
              }
              return k;
            });
          });
        } else if (adc_param[2] === 0xFA) {

          break;
        }
      } else {
        max_try--;
      }
    }
};


const waitForResponse = async () => {
  return new Promise((resolve, reject) => {
    const handler = (event) => {
      const data = new Uint8Array(event.data.buffer);
      resolve(data);
    };
    useUserstore.hidDevice.addEventListener('inputreport', handler);
    setTimeout(() => {
      useUserstore.hidDevice.removeEventListener('inputreport', handler);
      resolve(null);
    }, 2000);
  });
};

const updateUserStoreAxleInfo = () => {
  keyboardLayout.value.forEach(row => {
    row.forEach(key => {
      if (key.type === 'key' && key.selected) {
        const axisInfo = axisTypes.value.find(axis => axis.id === selectedAxis.value);
        if (axisInfo) {
          useUserstore.updateAxisForKey(
            key.k_rc[0], 
            key.k_rc[1], 
            { id: axisInfo.id, name: axisInfo.name, color: axisInfo.color }
          );
        }
      }
    });
  });
};

const mapEncoderDataToCircleKeys = () => {
  if (!encoderData.value || encoderData.value.length === 0) {
    setDefaultCircleKeyValuesIfNeeded();
    return;
  }
  
  const circleKeys = [];
  keyboardLayout.value.forEach(row => {
    row.forEach(key => {
      if (key.type === 'key' && key.isCircle) {
        circleKeys.push(key);
      }
    });
  });
  
  if (circleKeys.length === 0) return;
  
  const currentLayerData = encoderData.value[tier.value];
  if (!currentLayerData || currentLayerData.length === 0) {
    setDefaultCircleKeyValuesIfNeeded();
    return;
  }
  
  for (let i = 0; i < currentLayerData.length; i++) {
    const encoder = currentLayerData[i];
    if (encoder && encoder.left && encoder.right) {
      const leftCircleIndex = i * 2;
      const rightCircleIndex = i * 2 + 1;
      
      if (leftCircleIndex < circleKeys.length) {
        const leftKey = circleKeys[leftCircleIndex];
        if (!leftKey.values) leftKey.values = [];
        leftKey.values[tier.value] = {
          label: encoder.left.label || '无',
          direction: '逆时针',
          directionType: 'left',
          icon: '↶',
          value: encoder.left.value || 0,
          encoderId: i,
          clockwise: 0
        };
      }
      
      if (rightCircleIndex < circleKeys.length) {
        const rightKey = circleKeys[rightCircleIndex];
        if (!rightKey.values) rightKey.values = [];
        rightKey.values[tier.value] = {
          label: encoder.right.label || '无',
          direction: '顺时针',
          directionType: 'right',
          icon: '↷',
          value: encoder.right.value || 0,
          encoderId: i,
          clockwise: 1
        };
      }
    }
  }
};

// 圆形键默认值
const setDefaultCircleKeyValuesIfNeeded = () => {
  keyboardLayout.value.forEach(row => {
    row.forEach(key => {
      if (key.type === 'key' && key.isCircle) {
        if (!key.values) key.values = [];
        const currentValue = key.values[tier.value];
        if (!currentValue || (typeof currentValue !== 'object') || currentValue.encoderId === undefined) {
          key.values[tier.value] = {
            label: '无',
            direction: '',
            directionType: '',
            icon: '○',
            value: 0,
            encoderId: -1,
            clockwise: 0
          };
        }
      }
    });
  });
};

const updateKeyValues = () => {
  const k_layoutData = useUserstore.k_layoutData;
  if (!keyboardLayout.value.length || !k_layoutData || k_layoutData.length === 0) {
    return;
  }
  
  const rows = useUserstore.keyboard.k_rc.rows;
  const cols = useUserstore.keyboard.k_rc.cols;
  const totalKeyBytes = rows * cols * maxtier.value * 2;
  
  if (k_layoutData.length < totalKeyBytes) {
    return;
  }

  keyboardLayout.value.forEach(row => {
    row.forEach(key => {
      if (key.type === 'key') {
        const rowIndex = key.k_rc[0];
        const colIndex = key.k_rc[1];
        const keyIndex = rowIndex * cols + colIndex;
        const valueOffset = (tier.value * rows * cols * 2) + (keyIndex * 2);
        
        if (valueOffset + 1 < k_layoutData.length) {
          const lowByte = k_layoutData[valueOffset];
          const highByte = k_layoutData[valueOffset + 1];
          const keyValue = (lowByte << 8) | highByte;
 
          const keyName = getKeycodeName(keyValue);
          const keyLabel = getKeycodeLabel(keyName);
          
          if (!key.values) key.values = [];
          
          // 关键修改：检查是否是圆形键且已有 encoder 数据结构
          const isCircleKey = key.isCircle;
          const currentValue = key.values[tier.value];
          const isEncoderData = currentValue && 
                                typeof currentValue === 'object' && 
                                currentValue.encoderId !== undefined;
          
          if (!isCircleKey || !isEncoderData) {
            key.values[tier.value] = keyLabel;
          }
        }
      }
    });
  });

  fetchAllEncoderData();
};

//用于重新映射圆形键值的函数
const remapCircleKeyValues = () => {
  if (!encoderData.value || encoderData.value.length === 0) {
    return;
  }
  
  const circleKeys = [];
  keyboardLayout.value.forEach(row => {
    row.forEach(key => {
      if (key.type === 'key' && key.isCircle) {
        circleKeys.push(key);
      }
    });
  });
  
  if (circleKeys.length === 0) return;
  
  const currentLayerData = encoderData.value[tier.value];
  if (!currentLayerData || currentLayerData.length === 0) return;
  
  for (let i = 0; i < currentLayerData.length; i++) {
    const encoder = currentLayerData[i];
    if (encoder && encoder.left && encoder.right) {
      const leftCircleIndex = i * 2;
      const rightCircleIndex = i * 2 + 1;
      
      if (leftCircleIndex < circleKeys.length) {
        const leftKey = circleKeys[leftCircleIndex];
        if (!leftKey.values) leftKey.values = [];
        leftKey.values[tier.value] = {
          label: encoder.left.label || '无',
          direction: '逆时针',
          directionType: 'left',
          icon: '↶',
          value: encoder.left.value || 0,
          encoderId: i,
          clockwise: 0
        };
      }
      
      if (rightCircleIndex < circleKeys.length) {
        const rightKey = circleKeys[rightCircleIndex];
        if (!rightKey.values) rightKey.values = [];
        rightKey.values[tier.value] = {
          label: encoder.right.label || '无',
          direction: '顺时针',
          directionType: 'right',
          icon: '↷',
          value: encoder.right.value || 0,
          encoderId: i,
          clockwise: 1
        };
      }
    }
  }
};

const fetchAllEncoderData = async () => {
  if (isFetchingEncoder.value) {
    return;
  }
  
  if (!useUserstore.hidDevice || !useUserstore.hidDevice.opened) {
    setDefaultCircleKeyValuesIfNeeded();
    return;
  }
  
  isFetchingEncoder.value = true;
  const newEncoderData = [];
  
  for (let layer = 0; layer < maxtier.value; layer++) {
    for (let encoderId = 0; encoderId < encoderCount.value / 2; encoderId++) {
      const command = new Uint8Array(32);
      command.fill(0);
      command[0] = 0xFE;
      command[1] = 0x03;
      command[2] = layer;
      command[3] = encoderId;
      
      try {
        await useUserstore.hidDevice.sendReport(0x0, command);
        let response = await waitForDeviceResponse(2000);
        
        if (response && response[0] === 0xAA && response[1] === 0x55) {
          response = await waitForDeviceResponse(2000);
        }
        
        if (response && response.length >= 4) {
          const leftHigh = response[0];
          const leftLow = response[1];
          const rightHigh = response[2];
          const rightLow = response[3];
          
          const leftValue = (leftHigh << 8) | leftLow;
          const rightValue = (rightHigh << 8) | rightLow;
          
          if (!newEncoderData[layer]) {
            newEncoderData[layer] = [];
          }
          
          newEncoderData[layer][encoderId] = {
            left: {
              high: leftHigh,
              low: leftLow,
              value: leftValue,
              label: getKeycodeDisplayValue(leftValue)
            },
            right: {
              high: rightHigh,
              low: rightLow,
              value: rightValue,
              label: getKeycodeDisplayValue(rightValue)
            }
          };
        } else {
          if (!newEncoderData[layer]) {
            newEncoderData[layer] = [];
          }
          newEncoderData[layer][encoderId] = {
            left: { label: '无', value: 0 },
            right: { label: '无', value: 0 }
          };
        }
      } catch (error) {
        if (!newEncoderData[layer]) {
          newEncoderData[layer] = [];
        }
        newEncoderData[layer][encoderId] = {
          left: { label: '无', value: 0 },
          right: { label: '无', value: 0 }
        };
      }
      await new Promise(resolve => setTimeout(resolve, 50));
    }
  }
  
  encoderData.value = newEncoderData;

  remapCircleKeyValues();
  keyboardLayout.value = [...keyboardLayout.value];
  
  isFetchingEncoder.value = false;
};


const waitForDeviceResponse = (timeout) => {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('设备响应超时'));
      useUserstore.hidDevice.removeEventListener('inputreport', handler);
    }, timeout);

    const handler = (event) => {
      clearTimeout(timer);
      useUserstore.hidDevice.removeEventListener('inputreport', handler);
      resolve(new Uint8Array(event.data.buffer));
    };
    useUserstore.hidDevice.addEventListener('inputreport', handler);
  });
};

// 选择WASD按键
const selectWASD = async() => {
  if (axisTypes.value.length === 0) {
    await fetchSupportedAxes(true);
  }
  changenumber.value = true;
  deselectAll();
  const WASD_KEYCODES = {
    'W': 0x1A,
    'A': 0x04,
    'S': 0x16,
    'D': 0x07
  };
  const WASD_NAMES = ['W', 'A', 'S', 'D'];
  
  keyboardLayout.value.forEach(row => {
    row.forEach(key => {
      if (key.type === 'key' && !key.isCircle && !key.isBetweenCircles && key.values && key.values[tier.value]) {
        const keyValue = key.values[tier.value];
        if(keyValue === 'D' || keyValue === 0x07) {
          enableRT.value = adParams.value[key.code]?.rtmode === 1;
          triggerDistance.value = -adParams.value[key.code]?.norm_press_distance;
          if (adParams.value[key.code]?.rtmode === 1) {
            pressSensitivity.value = adParams.value[key.code].SEN_PRESS;
            returnSensitivity.value = adParams.value[key.code].SEN_RETURN;
            deadZoneBottom.value = adParams.value[key.code].dead_zone_bottom;
          }
        }
        if (typeof keyValue === 'string' && WASD_NAMES.includes(keyValue)) {
          key.selected = true;
        }
        if (typeof keyValue === 'number') {
          if (keyValue === WASD_KEYCODES.W || 
              keyValue === WASD_KEYCODES.A || 
              keyValue === WASD_KEYCODES.S || 
              keyValue === WASD_KEYCODES.D) {
            key.selected = true;
          }
        }
      }
    });
  });
  
  await new Promise(resolve => setTimeout(resolve, 1000));
  changenumber.value = false;
  changemaxtriggerDistance();
};

// 全选按钮
const selectAll = async() => {
  changenumber.value = true;
  enableRT.value = false;
  triggerDistance.value = -0.1;
  pressSensitivity.value = 0;
  returnSensitivity.value = 0;
  deadZoneBottom.value = 0;
  keyboardLayout.value.forEach(row => {
    row.forEach(key => {
      if (key.type === 'key' && !key.isCircle && !key.isBetweenCircles) {
        key.selected = true;
      }
    });
  });
  await new Promise(resolve => setTimeout(resolve, 1000));
  changenumber.value = false;
  changemaxtriggerDistance();
};

// 全不选按钮
const deselectAll = () => {
  enableRT.value = false;
  keyboardLayout.value.forEach(row => {
    row.forEach(key => {
      if (key.type === 'key') {
        key.selected = false;
      }
    });
  });
  changemaxtriggerDistance();
};

// 保存更改按钮
const saveChanges = async () => {
  if (activeTab.value === 'calibration') {
    if (isCalibrating.value) {
      saveCalibration();
    } else {
      startCalibration();
    }
  } else if (activeTab.value === 'switch') {
    try {
      const selectedKeys = [];
      keyboardLayout.value.forEach(row => {
        row.forEach(key => {
          if (key.type === 'key' && key.selected) {
            selectedKeys.push({
              row: key.k_rc[0],
              col: key.k_rc[1],
              axisType: selectedAxis.value
            });
          }
        });
      });
      if (selectedKeys.length === 0) {
        ElMessage.warning('请至少选择一个按键');
        return;
      }
      const headerCommand = new Uint8Array(32);
      headerCommand[0] = 0x37;
      headerCommand[1] = 0x34;
      headerCommand[3] = selectedKeys.length;
      await useUserstore.hidDevice.sendReport(0x0, headerCommand);

      let response = await waitForResponse();
      let retryCount = 10;
      while (retryCount > 0 && !(response && response[0] === 0xAA && response[1] === 0x55)) {
        response = await waitForResponse();
        retryCount--;
      }
      if (retryCount === 0) {
        throw new Error('未收到帧头的应答');
      }
      for (const key of selectedKeys) {
        const keyCommand = new Uint8Array(32);
        keyCommand[0] = 0x81;
        keyCommand[1] = (key.row << 5) | key.col;
        keyCommand[2] = key.axisType;
        await useUserstore.hidDevice.sendReport(0x0, keyCommand);
        response = await waitForResponse();
        retryCount = 10;
        while (retryCount > 0 && !(response && response[0] === 0xAA && response[1] === 0x55)) {
          response = await waitForResponse();
          retryCount--;
        }
        if (retryCount === 0) {
          throw new Error(`按键(${key.row},${key.col})的应答未收到`);
        }
      }
      const layerCommand = new Uint8Array(32);
      layerCommand[0] = 0x5A;
      layerCommand[1] = 0xA5;
      await useUserstore.hidDevice.sendReport(0x0, layerCommand);
      response = await waitForResponse();
      ElMessage.success('轴体配置保存成功');
      const axisInfo = axisTypes.value.find(axis => axis.id === selectedAxis.value);
        if (axisInfo) {
          selectedKeys.forEach(key => {
            const keyCode = `key-${key.row}-${key.col}`;
            const adParam = adParams.value[keyCode];
            if (adParam) {
              adParam.zhouti_type = axisInfo.id;
              adParam.zhouti_color = axisInfo.color;
              keyboardLayout.value = keyboardLayout.value.map(rowArr => {
                return rowArr.map(k => {
                  if (k.type === 'key' && k.k_rc[0] === key.row && k.k_rc[1] === key.col) {
                    return {
                      ...k,
                      color: axisInfo.color
                    };
                  }
                  return k;
                });
              });
            }
          });
        }
      updateUserStoreAxleInfo();
      deselectAll();
      updateKeyValues();
    } catch (error) {
      ElMessage.error(`保存轴体配置失败: ${error.message}`);
    }
  }else if (activeTab.value === 'performance') {
    try {
      changeinit();
      const selectedKeys = [];
      keyboardLayout.value.forEach(row => {
        row.forEach(key => {
          if (key.type === 'key' && key.selected) {
            // adParams.value[key.code].norm_press_distance = -triggerDistance.value;
            if(enableRT.value){
              adParams.value[key.code].rtmode = 1;
              adParams.value[key.code].SEN_PRESS = pressSensitivity.value;
              adParams.value[key.code].SEN_RETURN = returnSensitivity.value;
              adParams.value[key.code].dead_zone_bottom = deadZoneBottom.value;
            }else {
              adParams.value[key.code].rtmode = 0;
            }
            const keyCode = key.code;
            const adParam = adParams.value[keyCode];
            if (adParam) {
              selectedKeys.push({
                row: key.k_rc[0],
                col: key.k_rc[1],
                adParam: { ...adParam }
              });
            }
          }
        });
      });

      if (selectedKeys.length === 0) {
        ElMessage.warning('请至少选择一个按键');
        return;
      }
      const headerCommand = new Uint8Array(32);
      headerCommand[0] = 0x37;
      headerCommand[1] = 0x33;
      headerCommand[3] = selectedKeys.length;
      await useUserstore.hidDevice.sendReport(0x0, headerCommand);
      let response = await waitForResponse();
      let retryCount = 10;
      while (retryCount > 0 && !(response && response[0] === 0xAA && response[1] === 0x55)) {
        response = await waitForResponse();
        retryCount--;
      }
      if (retryCount === 0) {
        throw new Error('未收到帧头的应答');
      }
      for (const key of selectedKeys) {
        const { row, col } = key;
        const keyCommand = new Uint8Array(32);
        keyCommand[0] = 0x81;
        keyCommand[1] = (row << 5) | col;
        keyCommand[2] = enableRT.value?1:0;
        const norm_press_distance = ref(0);
        const selectedAxisObj = axisTypes.value.find(axis => axis.color === key.adParam.zhouti_color);
        if(selectedAxisObj.max >= -triggerDistance.value){
          norm_press_distance.value = Math.round(-triggerDistance.value * 1000);
        }else {
          norm_press_distance.value = Math.round(selectedAxisObj.max * 1000); 
        }
        keyCommand[3] = norm_press_distance.value & 0xFF;
        keyCommand[4] = (norm_press_distance.value >> 8) & 0xFF;
        const dead_zone_bottom = Math.round(deadZoneBottom.value * 1000);
        keyCommand[5] = dead_zone_bottom & 0xFF;
        keyCommand[6] = (dead_zone_bottom >> 8) & 0xFF;
        const SEN_PRESS = Math.round(pressSensitivity.value * 1000);
        keyCommand[7] = SEN_PRESS & 0xFF;
        keyCommand[8] = (SEN_PRESS >> 8) & 0xFF;
        const SEN_RETURN = Math.round(returnSensitivity.value * 1000);
        keyCommand[9] = SEN_RETURN & 0xFF;
        keyCommand[10] = (SEN_RETURN >> 8) & 0xFF;
        await useUserstore.hidDevice.sendReport(0x0, keyCommand);
        response = await waitForResponse();
        retryCount = 10;
        while (retryCount > 0 && !(response && response[0] === 0xAA && response[1] === 0x55)) {
          response = await waitForResponse();
          retryCount--;
        }
        if (retryCount === 0) {
          throw new Error(`按键(${row},${col})的应答未收到`);
        }
      }
      response = await waitForResponse();
      ElMessage.success('性能参数保存成功');

    } catch (error) {
      // ElMessage.error(`保存性能参数失败: ${error.message}`);
    }
  }
};

const changemaxtriggerDistance = () => {
  maxtriggerDistance.value = 3.1
  keyboardLayout.value.forEach(row => {
    row.forEach(key => {
      if (key.type === 'key' && key.selected) {
        const selectedAxisObj = axisTypes.value.find(axis => axis.color === key.color);
        if(maxtriggerDistance.value < selectedAxisObj.max){
          maxtriggerDistance.value = selectedAxisObj.max;
        }
      }
    });
  });  
}

const toggleKeyboardKey = (key, event) => {
  if (key.type === 'key') {
    if (key.isCircle || key.isBetweenCircles) {
      pressedKeys.value.add(key.code);
      setTimeout(() => {
        pressedKeys.value.delete(key.code);
      }, 200);
      
      if (key.isCircle) {
        ElMessage.info('旋钮键不可选择');
      } else {
        ElMessage.info('此按键不可选择');
      }
      return;
    }
    
    if (activeTab.value === 'switch') {
      key.selected = !key.selected;
    } else if (activeTab.value === 'performance') {
      isSettingFromKey.value = true;
      key.selected = !key.selected;
      currentKey.value = key;
      const keyCode = key.code;
      const adParam = adParams.value[keyCode];
      if (adParam) {
        enableRT.value = adParam.rtmode === 1;
        triggerDistance.value = -adParam.norm_press_distance;
        if (adParam.rtmode === 1) {
          pressSensitivity.value = adParam.SEN_PRESS;
          returnSensitivity.value = adParam.SEN_RETURN;
          deadZoneBottom.value = adParam.dead_zone_bottom;
        }
      }
      changemaxtriggerDistance();
    } else if (activeTab.value === 'dks') {
      if (selectedDksKey.value && selectedDksKey.value.code === key.code) {
        selectedDksKey.value = null;
        key.selected = false;
      } else {
        if (selectedDksKey.value) {
          const prevKey = findKeyByCode(selectedDksKey.value.code);
          if (prevKey) prevKey.selected = false;
        }
        selectedDksKey.value = {...key};
        key.selected = true;
      }
    } else if (activeTab.value === 'socd') {
      if (selectingSocdKeyIndex.value !== null) {
        const otherIndex = selectingSocdKeyIndex.value === 0 ? 1 : 0;
        if (socdKeys.value[otherIndex] && 
            socdKeys.value[otherIndex].k_rc.join(',') === key.k_rc.join(',')) {
          ElMessage.warning('不能选择相同的键作为SOCD对');
          return;
        }
        socdKeys.value[selectingSocdKeyIndex.value] = {
          value: key.values[tier.value],
          k_rc: key.k_rc,
          row: key.k_rc[0],
          col: key.k_rc[1]
        };
        selectingSocdKeyIndex.value = null;
        keyboardLayout.value.forEach(row => {
          row.forEach(k => {
            if (k.type === 'key') {
              k.selected = false;
            }
          });
        });
      } else {
        pressedKeys.value.add(key.code);
        setTimeout(() => {
          pressedKeys.value.delete(key.code);
        }, 200);
      }
    } else if (activeTab.value === 'mt') {
      if (selectedMtKey.value && selectedMtKey.value.code === key.code) {
        selectedMtKey.value = null;
        key.selected = false;
      } else {
        if (selectedMtKey.value) {
          const prevKey = findKeyByCode(selectedMtKey.value.code);
          if (prevKey) prevKey.selected = false;
        }
        selectedMtKey.value = {...key};
        key.selected = true;
      }
    } else if (activeTab.value === 'tgl') {
      if (selectedTglKey.value && selectedTglKey.value.code === key.code) {
        selectedTglKey.value = null;
        key.selected = false;
      } else {
        if (selectedTglKey.value) {
          const prevKey = findKeyByCode(selectedTglKey.value.code);
          if (prevKey) prevKey.selected = false;
        }
        selectedTglKey.value = {...key};
        key.selected = true;
      }
    } else if (activeTab.value === 'rs') {
      if (selectedRsKey.value && selectedRsKey.value.code === key.code) {
        selectedRsKey.value = null;
        key.selected = false;
      } else {
        if (selectedRsKey.value) {
          const prevKey = findKeyByCode(selectedRsKey.value.code);
          if (prevKey) prevKey.selected = false;
        }
        selectedRsKey.value = {...key};
        key.selected = true;
      }
    } else {
      pressedKeys.value.add(key.code);
      setTimeout(() => {
        pressedKeys.value.delete(key.code);
      }, 200);
    }
  }
};

const findKeyByCode = (code) => {
  for (const row of keyboardLayout.value) {
    for (const key of row) {
      if (key.type === 'key' && key.code === code) {
        return key;
      }
    }
  }
  return null;
};

const getKeyColor = (key) => {
  if (key.type !== 'key') return '#444';
  if (key.isCircle || key.isBetweenCircles) {
    return '#555';
  }
  if (activeTab.value === 'switch') {
    if (key.selected && selectedAxis.value !== null) {
      const selectedAxisObj = axisTypes.value.find(axis => axis.id === selectedAxis.value);
      if (selectedAxisObj) return selectedAxisObj.color;
    }
    if (key.color) return key.color;
    const axisInfo = useUserstore.getAxisForKey(key.k_rc[0], key.k_rc[1]);
    if (axisInfo && axisInfo.color) {
      return axisInfo.color;
    }
    const keyCode = key.code;
    const adParam = adParams.value[keyCode];
    if (adParam && adParam.zhouti_color) {
      return adParam.zhouti_color;
    }
  }
  
  if (key.color) return key.color;
  const axisInfo = useUserstore.getAxisForKey(key.k_rc[0], key.k_rc[1]);
  if (axisInfo && axisInfo.color) {
    return axisInfo.color;
  }
  const keyCode = key.code;
  const adParam = adParams.value[keyCode];
  if (adParam && adParam.zhouti_color) {
    return adParam.zhouti_color;
  }
  
  return '#444';
};

const isKeyCalibrating = (key) => {
  const keyCode = key.code;
  return calibrationStatus.value[keyCode] === false;
};

const startCalibration = async () => {
  try {
    isCalibrating.value = true;
    calibrationStatus.value = {};
    calibrationValues.value = {};
    const command = new Uint8Array(32);
    command[0] = 0x38;
    command[1] = 0x38;
    command[2] = 0x31;
    await useUserstore.hidDevice.sendReport(0x0, command);
    let reply = await waitForResponse();
    let tryCount = 10;
    while (tryCount > 0 && !(reply[0] === 0xAA && reply[1] === 0x55)) {
      reply = await waitForResponse();
      tryCount--;
    }
    if (tryCount === 0) {
      throw new Error('未收到设备校准启动确认');
    }
    ElMessage.success('校准已启动，请按键进行校准');
    startCalibrationDataListener();
  } catch (error) {
    ElMessage.error(`启动校准失败: ${error.message}`);
    isCalibrating.value = false;
  }
};

// 监听校准数据
const startCalibrationDataListener = async () => {
  while (isCalibrating.value) {
    const report = await waitForResponse(100);
    if (!report) continue;
    if (report[0] === 0x28 && report[1] === 0x02 && report[2] === 0xff) {
      const coord1 = report[3];
      if (coord1 !== 0xFF) {
        const status1 = report[4];
        const topAdLow1 = report[5];
        const topAdHigh1 = report[6];
        const botAdLow1 = report[7];
        const botAdHigh1 = report[8];
        const topAd1 = (topAdHigh1 << 8) | topAdLow1;
        const botAd1 = (botAdHigh1 << 8) | botAdLow1;
        
        const row1 = coord1 >> 5;
        const col1 = coord1 & 0x1F;
        const keyCode1 = `key-${row1}-${col1}`;
        
        calibrationStatus.value = {
          ...calibrationStatus.value,
          [keyCode1]: status1 === 1
        };
        
        calibrationData.value = {
          ...calibrationData.value,
          [keyCode1]: {
            val1: topAd1,
            val2: botAd1
          }
        };
      }
      const coord2 = report[9];
      if (coord2 !== 0xFF) {
        const status2 = report[10];
        const topAdLow2 = report[11];
        const topAdHigh2 = report[12];
        const botAdLow2 = report[13];
        const botAdHigh2 = report[14];
        const topAd2 = (topAdHigh2 << 8) | topAdLow2;
        const botAd2 = (botAdHigh2 << 8) | botAdLow2;
        
        const row2 = coord2 >> 5;
        const col2 = coord2 & 0x1F;
        const keyCode2 = `key-${row2}-${col2}`;
        
        calibrationStatus.value = {
          ...calibrationStatus.value,
          [keyCode2]: status2 === 1
        };
        
        calibrationData.value = {
          ...calibrationData.value,
          [keyCode2]: {
            val1: topAd2,
            val2: botAd2
          }
        };
      }
      const coord3 = report[15];
      if (coord3 !== 0xFF) {
        const status3 = report[16];
        const topAdLow3 = report[17];
        const topAdHigh3 = report[18];
        const botAdLow3 = report[19];
        const botAdHigh3 = report[20];
        const topAd3 = (topAdHigh3 << 8) | topAdLow3;
        const botAd3 = (botAdHigh3 << 8) | botAdLow3;
        
        const row3 = coord3 >> 5;
        const col3 = coord3 & 0x1F;
        const keyCode3 = `key-${row3}-${col3}`;
        
        calibrationStatus.value = {
          ...calibrationStatus.value,
          [keyCode3]: status3 === 1
        };
        
        calibrationData.value = {
          ...calibrationData.value,
          [keyCode3]: {
            val1: topAd3,
            val2: botAd3
          }
        };
      }
      const coord4 = report[21];
      if (coord4 !== 0xFF) {
        const status4 = report[22];
        const topAdLow4 = report[23];
        const topAdHigh4 = report[24];
        const botAdLow4 = report[25];
        const botAdHigh4 = report[26];
        const topAd4 = (topAdHigh4 << 8) | topAdLow4;
        const botAd4 = (botAdHigh4 << 8) | botAdLow4;
        
        const row4 = coord4 >> 5;
        const col4 = coord4 & 0x1F;
        const keyCode4 = `key-${row4}-${col4}`;
        
        calibrationStatus.value = {
          ...calibrationStatus.value,
          [keyCode4]: status4 === 1
        };
        
        calibrationData.value = {
          ...calibrationData.value,
          [keyCode4]: {
            val1: topAd4,
            val2: botAd4
          }
        };
      }
    }
    else if (report[2] === 0xFA) {
      ElMessage.success('所有按键校准完成');
      isCalibrating.value = false;
      break;
    }
  }
};

// 保存校准
const saveCalibration = async () => {
  try {
    const command = new Uint8Array(32);
    command[0] = 0x38;
    command[1] = 0x38;
    command[2] = 0x32;
    await useUserstore.hidDevice.sendReport(0x0, command);
    await waitForResponse();
    ElMessage.success('校准数据已保存');
    isCalibrating.value = false;

  } catch (error) {
    ElMessage.error(`保存校准失败: ${error.message}`);
  }
};

// 检查按键是否已校准
const isCalibrated = (key) => {
  const keyCode = key.code;
  return calibrationStatus.value[keyCode] === true;
};


const generateDisplayKeyboardLayout = () => {
  const keyboardLayout = currentDisplayLayout.value === 'main' 
    ? keyboardLayouts.mainKeyboard 
    : keyboardLayouts.functionKeyboard;
  
  const layout = [];
  let baseWidth = currentDisplayLayout.value === 'main' 
    ? baseKeyWidth_under 
    : baseKeyWidth_under * 1.2;
  
  let baseHeight = currentDisplayLayout.value === 'main' 
    ? baseKeyHeight_under 
    : baseKeyHeight_under * 1.2;
  
  let baseYOffset = 0;
  let displayCircleKeyCounter = 0;
  
  keyboardLayout.k_layout.forEach((row, rowIndex) => {
    const newRow = [];
    let currentMarginLeft = 0;
    let currentYOffset = baseYOffset;
    let pendingWidth = baseWidth;
    let pendingHeight = baseHeight;    
    
    row.forEach(item => {
      if (typeof item === 'string') {
        const isCircle = item.includes('\n\n\n\n\n\n\n\n\nrot');
        if (isCircle) {
          displayCircleKeyCounter++;
        }
        let k_rc, keycode;
        if (item.includes(':')) {
          [k_rc, keycode] = item.split(':');
        } else {
          k_rc = item;
          keycode = '0';
        }

        if (k_rc.includes('\n')) {
          k_rc = k_rc.split('\n')[0];
        }
        
        const [row, col] = k_rc.split(',').map(Number);
        const isTall = pendingHeight > baseHeight;
        let rawValue;
        
        if (keycode.startsWith('0x')) {
          rawValue = parseInt(keycode, 16);
        } else {
          if (/[a-fA-F]/.test(keycode)) {
            rawValue = parseInt(keycode, 16);
          } else {
            rawValue = parseInt(keycode, 10);
          }
        }
        if (isNaN(rawValue)) {
          rawValue = 0;
        }
        
        const uniqueId = isCircle 
          ? `display-circle-${displayCircleKeyCounter}-${row}-${col}` 
          : `display-key-${row}-${col}`;
          
        newRow.push({
          type: 'key',
          code: uniqueId,
          k_rc: [row, col],
          originalMatrix: [row, col],
          uniqueId: isCircle ? `display-circle-${displayCircleKeyCounter}` : null,
          width: pendingWidth,
          isTall: isTall,
          marginLeft: currentMarginLeft,
          marginTop: currentYOffset * baseHeight,
          value: getKeycodeDisplayValue(rawValue),
          rawValue: rawValue,
          isCircle: isCircle
        });

        currentMarginLeft = 0;
        pendingWidth = baseWidth;
        pendingHeight = baseHeight;

      } else if (item.x !== undefined) {
        currentMarginLeft = item.x * baseWidth;
      } else if (item.w !== undefined) {
        pendingWidth = item.w * baseWidth;
      } else if (item.y !== undefined) {
        currentYOffset = baseYOffset + item.y;
      } else if (item.h !== undefined) {
        pendingHeight = item.h * baseHeight;
      }
    });
    
    layout.push(newRow);
    if (newRow.length > 0) {
      const lastKey = newRow[newRow.length - 1];
      baseYOffset = lastKey.marginTop / baseHeight;
    }
  });
  displayKeyboardLayout.value = layout;
};

const getKeycodeDisplayValue = (keycode) => {
  try {
    const name = getKeycodeName(keycode);
    return getKeycodeLabel(name) || '?';
  } catch {
    return '?';
  }
};

watch(currentDisplayLayout, () => {
  generateDisplayKeyboardLayout();
  const prevSelectedValues = selectedKeys.value.map(k => k.value);
  nextTick(() => {
    restoreSelection(prevSelectedValues);
  });
});

const restoreSelection = (prevSelectedValues) => {
  selectedKeys.value = [];
  for (const row of displayKeyboardLayout.value) {
    for (const key of row) {
      if (key.type === 'key' && prevSelectedValues.includes(key.value)) {
        selectedKeys.value.push(key);
      }
    }
  }
};

// 拖拽开始时，将键数据存入数据传输对象
const handleDragStart = (e, key) => {
  if (key.type !== 'key') return;
  if (key.isCircle || key.isBetweenCircles) {
    e.preventDefault();
    e.dataTransfer.effectAllowed = 'none';
    return;
  }
  
  // 判断是主键盘还是副键盘（通过是否有 values 属性判断）
  const isMainKeyboard = key.values !== undefined;
  
  let keyData;
  
  if (activeTab.value === 'tgl') {
    // TGL 需要 rawValue，需要从不同来源获取
    let rawValue, displayValue, k_rc;
    
    if (isMainKeyboard) {
      // 主键盘：需要从 key.values 获取键值，然后查找对应的 rawValue
      const keyLabel = key.values[tier.value];
      k_rc = key.k_rc;
      
      // 从 displayKeyboardLayout 中查找对应的 rawValue
      let foundRawValue = 0;
      for (const row of displayKeyboardLayout.value) {
        for (const displayKey of row) {
          if (displayKey.type === 'key' && displayKey.value === keyLabel) {
            foundRawValue = displayKey.rawValue;
            break;
          }
        }
        if (foundRawValue) break;
      }
      rawValue = foundRawValue;
      displayValue = keyLabel;
    } else {
      // 副键盘：直接使用已有属性
      rawValue = key.rawValue;
      displayValue = key.value;
      k_rc = key.k_rc;
    }
    
    keyData = JSON.stringify({
      value: displayValue,
      rawValue: rawValue,
      k_rc: k_rc,
      source: isMainKeyboard ? 'main-keyboard' : 'display-keyboard'
    });
  } 
  else if (activeTab.value === 'mt') {
    // MT 同样需要 rawValue
    let rawValue, displayValue, k_rc;
    
    if (isMainKeyboard) {
      const keyLabel = key.values[tier.value];
      k_rc = key.k_rc;
      
      let foundRawValue = 0;
      for (const row of displayKeyboardLayout.value) {
        for (const displayKey of row) {
          if (displayKey.type === 'key' && displayKey.value === keyLabel) {
            foundRawValue = displayKey.rawValue;
            break;
          }
        }
        if (foundRawValue) break;
      }
      rawValue = foundRawValue;
      displayValue = keyLabel;
    } else {
      rawValue = key.rawValue;
      displayValue = key.value;
      k_rc = key.k_rc;
    }
    
    keyData = JSON.stringify({
      value: displayValue,
      rawValue: rawValue,
      k_rc: k_rc,
      source: isMainKeyboard ? 'main-keyboard' : 'display-keyboard'
    });
  }
  else if (activeTab.value === 'rs') {
    // RS 同样需要 rawValue
    let rawValue, displayValue, k_rc;
    
    if (isMainKeyboard) {
      const keyLabel = key.values[tier.value];
      k_rc = key.k_rc;
      
      let foundRawValue = 0;
      for (const row of displayKeyboardLayout.value) {
        for (const displayKey of row) {
          if (displayKey.type === 'key' && displayKey.value === keyLabel) {
            foundRawValue = displayKey.rawValue;
            break;
          }
        }
        if (foundRawValue) break;
      }
      rawValue = foundRawValue;
      displayValue = keyLabel;
    } else {
      rawValue = key.rawValue;
      displayValue = key.value;
      k_rc = key.k_rc;
    }
    
    keyData = JSON.stringify({
      value: displayValue,
      rawValue: rawValue,
      k_rc: k_rc,
      source: isMainKeyboard ? 'main-keyboard' : 'display-keyboard'
    });
  }
  else if (activeTab.value === 'dks') {
    keyData = JSON.stringify({
      value: key.value,
      k_rc: key.k_rc,
      source: 'display-keyboard'
    });
  }
  else if (activeTab.value === 'socd') {
    keyData = JSON.stringify({
      value: key.values[tier.value],
      k_rc: key.k_rc,
      source: 'main-keyboard'
    });
  }
  
  if (keyData) {
    e.dataTransfer.setData('application/json', keyData);
    e.dataTransfer.effectAllowed = 'copy';
    e.target.style.opacity = '0.5';
  }
};

const removeSelectedKey = (index) => {
    selectedKey.value[index] = { value: null, k_rc: null };
};

const getCircleColor = (segmentIndex) => {
  const colors = ['#ff6b6b', '#4ecdc4', '#ffe66d', '#6b5b95'];
  return colors[segmentIndex] || '#666';
};

// 清除所有
const clearAll = () => {
  k_rcData.value = Array(4).fill().map(() => Array(4).fill(false));
  drawnLines.value = [];
  selectedKey.value = Array(4).fill().map(() => ({ value: null, k_rc: null }));
  concaveLines.value = [];
};

const getAutoDksIndex = () => {
  const status1 = countconve.value[1];
  const status2 = countconve.value[2];
  if (status1 == undefined) return 16;
  if ( status2 == undefined) return 17;
  return 17;
};

// 保存矩阵设置
const applyDks = async () => {  
  if (!selectedDksKey.value) {
    ElMessage.warning('请先选择一个按键');
    return;
  }
  try {
    const frame = new Uint8Array(32);
    const row = selectedDksKey.value.k_rc[0];
    const col = selectedDksKey.value.k_rc[1];
    const keycodes = selectedKey.value.map(item => {
      if (item && item.k_rc) {
        for (const displayRow of displayKeyboardLayout.value) {
          for (const key of displayRow) {
            if (key.type === 'key' && 
                key.k_rc[0] === item.k_rc[0] && 
                key.k_rc[1] === item.k_rc[1]) {
              return key.rawValue; // 直接使用原始值
            }
          }
        }
      }
      return 0;
    });
    let count = getAutoDksIndex();
    frame[0] = 0x37;
    frame[1] = 0x37;
    frame[2] = 0x31;
    frame[3] = count;
    frame[4] = 0x7F;
    frame[5] = (row << 5) | col;
    frame[6] = tier.value;
    for (let i = 0; i < 4; i++) {
      frame[7 + i] = keycodes[i] & 0xFF;
    }
    for (let i = 0; i < 12; i++) {
      frame[11 + i] = dksParams.value.stateBytes[i];
    }
    for(let i = 0; i < 4; i++){
      if((frame[7 + i] != 0) && (frame[12 + i*3] == 0)){
        frame[11 + i*3] = 0x3<<i*2
      }
    }
    
    await useUserstore.hidDevice.sendReport(0x0, frame);
    const response = await waitForResponse();
    const keyCode = `key-${row}-${col}`;
    Object.keys(dksStatus.value).forEach(key => {
      if (dksStatus.value[key] === count - 15) {
        delete dksStatus.value[key];
      }
    });
    Object.keys(tierDKS.value).forEach(key => {
      if (tierDKS.value[key] === tier.value && 
          (key === keyCode)) {
        delete tierDKS.value[key];
      }
    });
    tierDKS.value[keyCode] = tier.value
    dksStatus.value[keyCode] = count-15;
    countconve.value[count-15] = dksParams.value.stateBytes;
    countkey.value[count-15] = keycodes;
    if (response && response[0] === 0xAA && response[1] === 0x55) {
      ElMessage.success('DKS配置保存成功');
    } else {
      throw new Error('设备响应异常');
    }
  } catch (error) {
    ElMessage.error(`保存DKS配置失败: ${error.message}`);
  }
};

const clearMatrix = async () => {
  if (!selectedDksKey.value) {
    ElMessage.warning('请先选择一个按键');
    return;
  }
  try {
    const frame = new Uint8Array(32);
    const row = selectedDksKey.value.k_rc[0];
    const col = selectedDksKey.value.k_rc[1];
    const keyCode = `key-${row}-${col}`;
    if (dksStatus.value[keyCode] == undefined) {
      ElMessage.warning('该按键并未设DKS');
      return;
    }
    frame[0] = 0x37;
    frame[1] = 0x37;
    frame[2] = 0x32;
    frame[3] = dksStatus.value[keyCode] + 15;
    frame[4] = 0xFF;
    frame[5] = (row << 5) | col;
    frame[6] = tier.value;
    await useUserstore.hidDevice.sendReport(0x0, frame);
    const response = await waitForResponse();
    countconve.value[dksStatus.value[keyCode]] = undefined;
    countkey.value[dksStatus.value[keyCode]] = undefined;
    dksStatus.value[keyCode] = undefined;
    tierDKS.value[keyCode] = undefined
    if (response && response[0] === 0xAA && response[1] === 0x55) {
      ElMessage.success('DKS已清除');
    } else {
      throw new Error('设备响应异常');
    }
  } catch (error) {
    ElMessage.error(`清除DKS失败: ${error.message}`);
  }
};

const initDks = async () => {
  let index = 10;
  const command = new Uint8Array(32);
  command[0] = 0x38;
  command[1] = 0x38;
  command[2] = 0x33;
  await useUserstore.hidDevice.sendReport(0x0, command);
  while(index > 0){
    index--;
    const response = await waitForResponse();
    if(response[2] === 0xfa){
      break;
    }
    if (response && response[0] === 0x28 && response[1] === 0x03 && response[4] === 0x7f) {
      const count = response[3];
      const rowCol = response[5];
      const layer = response[6];
      const keycodes = response.slice(7, 11);
      const stateBytes = response.slice(11, 23);
      dksParams.value.stateBytes = stateBytes;
      const row = rowCol >> 5;
      const col = rowCol & 0x1F;
      const keyCode = `key-${row}-${col}`;
      tierDKS.value[keyCode] = layer
      dksStatus.value[keyCode] = count - 15;
      countconve.value[count - 15] = response;
      countkey.value[count - 15] = keycodes;
      selectedKey.value = Array(4).fill().map(() => ({ value: null, k_rc: null }));
      for (let i = 0; i < 4; i++) {
        const keycodeValue = keycodes[i];
        if (keycodeValue !== 0) {
          let foundKey = null;
          for (const row of displayKeyboardLayout.value) {
            for (const key of row) {
              if (key.type === 'key' && key.rawValue === keycodeValue) {
                foundKey = key;
                break;
              }
            }
            if (foundKey) break;
          }
          if (foundKey) {
            selectedKey.value[i] = {
              value: foundKey.value,
              k_rc: foundKey.k_rc
            };
          } else {
            selectedKey.value[i] = {
              value: `0x${keycodeValue.toString(16)}`,
              k_rc: [row, col]
            };
          }
        }
      }   
          updateMatrixFromStateBytes(stateBytes);
          updateConcaveLinesFromMatrix();
    }
  }
};

const handleDksKeyClick = (key) => {
  const dksIndex = dksStatus.value[key.code];
  const response = countconve.value[dksIndex];
  const count = response[3];
      const rowCol = response[5];
      const layer = response[6];
      const keycodes = response.slice(7, 11);
      const stateBytes = response.slice(11, 23);
      dksParams.value.stateBytes = stateBytes;
      const row = rowCol >> 5;
      const col = rowCol & 0x1F;
      const keyCode = `key-${row}-${col}`;
      tierDKS.value[keyCode] = layer
      dksStatus.value[keyCode] = count - 15;
      countconve.value[count - 15] = response;
      countkey.value[count - 15] = keycodes;
      selectedKey.value = Array(4).fill().map(() => ({ value: null, k_rc: null }));
      for (let i = 0; i < 4; i++) {
        const keycodeValue = keycodes[i];
        if (keycodeValue !== 0) {
          let foundKey = null;
          for (const row of displayKeyboardLayout.value) {
            for (const key of row) {
              if (key.type === 'key' && key.rawValue === keycodeValue) {
                foundKey = key;
                break;
              }
            }
            if (foundKey) break;
          }
          if (foundKey) {
            selectedKey.value[i] = {
              value: foundKey.value,
              k_rc: foundKey.k_rc
            };
          } else {
            selectedKey.value[i] = {
              value: `0x${keycodeValue.toString(16)}`,
              k_rc: [row, col]
            };
          }
        }
      }   
          updateMatrixFromStateBytes(stateBytes);
          updateConcaveLinesFromMatrix();
    
};

// 修改handleDragEnd函数
const handleDragEnd = (e) => {
  e.target.style.opacity = '1';
  e.target.style.transform = 'scale(1)';
};

// 将键盘键赋值给左侧选中的单元格
const assignKeyToLeft = (key) => {
  if (activeLeftIndex.value !== null && key.type === 'key') {
    selectedKey.value[activeLeftIndex.value] = {
      value: key.value,
      k_rc: key.k_rc
    };
    activeLeftIndex.value = null;
    displayKeyboardLayout.value.forEach(row => {
      row.forEach(k => {
        if (k.type === 'key') {
          k.selectedForLeft = false;
        }
      });
    });
  }
};

// 高亮键盘键（鼠标悬停效果）
const highlightKey = (key) => {
  if (activeLeftIndex.value !== null && key.type === 'key') {
    highlightedKey.value = key;
    key.selectedForLeft = true;
  }
};

// 取消高亮
const unhighlightKey = (key) => {
  if (key.type === 'key') {
    key.selectedForLeft = false;
  }
};

const handleSegmentHover = (segmentIndex) => {
  if (isVerticalDrawing.value && startSegment.value !== null && segmentIndex > startSegment.value) {
    drawVerticalConnection(startSegment.value, segmentIndex);
  }
};

const drawVerticalConnection = (startSeg, endSeg) => {
  const segmentHeight = 100;
  const x = 56;
  const startY = startSeg * segmentHeight + segmentHeight / 2;
  const endY = endSeg * segmentHeight + segmentHeight / 2 - 40;
  verticalLines.value = verticalLines.value.filter(line => 
    line.startSegment !== startSeg
  );
  verticalLines.value.push({
    x1: x,
    y1: startY,
    x2: x,
    y2: endY,
    startSegment: startSeg,
    endSegment: endSeg
  });
  updateMatrixFromVerticalLines();
};


const updateMatrixFromVerticalLines = () => {
  k_rcData.value = Array(4).fill().map(() => Array(4).fill(false));
  verticalLines.value.forEach(line => {
    const startRow = line.startSegment;
    const endRow = line.endSegment;
    for (let row = startRow; row <= endRow; row++) {
      for (let col = startRow; col <= endRow; col++) {
        if (row === col) {
          k_rcData.value[row][col] = true;
        } else if (row < col) {
          k_rcData.value[row][col] = true;
        }
      }
    }
  });
};



const updateConcaveLinesFromMatrix = () => {
  concaveLines.value = [];
  const points = [
    { x: 100, y: 50 },
    { x: 100, y: 170 },
    { x: 200, y: 170 },
    { x: 200, y: 50 }
  ];

  for (let startPoint = 0; startPoint < 4; startPoint++) {
    for (let endPoint = startPoint + 1; endPoint < 4; endPoint++) {
      if (k_rcData.value[startPoint][endPoint]) {
        switch (true) {
          case (startPoint === 0 && endPoint === 1):
            concaveLines.value.push({
              x1: points[0].x,
              y1: points[0].y,
              x2: points[1].x,
              y2: points[1].y - 45,
              startPoint: startPoint,
              endPoint: endPoint,
              colorIndex: startPoint
            });
            break;
            
          case (startPoint === 1 && endPoint === 2):
            concaveLines.value.push({
              x1: points[1].x,
              y1: points[1].y,
              x2: points[2].x - 45,
              y2: points[2].y,
              startPoint: startPoint,
              endPoint: endPoint,
              colorIndex: startPoint
            });
            break;
            
          case (startPoint === 2 && endPoint === 3):
            concaveLines.value.push({
              x1: points[2].x,
              y1: points[2].y,
              x2: points[3].x,
              y2: points[3].y + 35,
              startPoint: startPoint,
              endPoint: endPoint,
              colorIndex: startPoint
            });
            break;
            
          case (startPoint === 0 && endPoint === 2):
            concaveLines.value.push({
              x1: points[0].x,
              y1: points[0].y,
              x2: points[1].x,
              y2: points[1].y,
              startPoint: startPoint,
              endPoint: 1,
              colorIndex: startPoint
            });
            concaveLines.value.push({
              x1: points[1].x,
              y1: points[1].y,
              x2: points[2].x - 45,
              y2: points[2].y,
              startPoint: 1,
              endPoint: endPoint,
              colorIndex: startPoint
            });
            break;
            
          case (startPoint === 0 && endPoint === 3):
            concaveLines.value.push({
              x1: points[0].x,
              y1: points[0].y,
              x2: points[1].x,
              y2: points[1].y,
              startPoint: startPoint,
              endPoint: 1,
              colorIndex: startPoint
            });
            concaveLines.value.push({
              x1: points[1].x,
              y1: points[1].y,
              x2: points[2].x,
              y2: points[2].y,
              startPoint: 1,
              endPoint: 2,
              colorIndex: startPoint
            });
            concaveLines.value.push({
              x1: points[2].x,
              y1: points[2].y,
              x2: points[3].x,
              y2: points[3].y + 35,
              startPoint: 2,
              endPoint: endPoint,
              colorIndex: startPoint
            });
            break;
            
          case (startPoint === 1 && endPoint === 3):
            concaveLines.value.push({
              x1: points[1].x,
              y1: points[1].y,
              x2: points[2].x,
              y2: points[2].y,
              startPoint: startPoint,
              endPoint: 2,
              colorIndex: startPoint
            });
            concaveLines.value.push({
              x1: points[2].x,
              y1: points[2].y,
              x2: points[3].x,
              y2: points[3].y + 35,
              startPoint: 2,
              endPoint: endPoint,
              colorIndex: startPoint
            });
            break;
        }
      }
    }
  }
  for (let i = 0; i < 4; i++) {
    for (let j = i + 1; j < 4; j++) {
      if (k_rcData.value[i][j]) {
        for (let k = i; k <= j; k++) {
          k_rcData.value[k][k] = true;
        }
      }
    }
  }
};

// 添加凹形区域拖拽放置处理函数
const onConcaveDrop = (e, index) => {
  e.preventDefault();
  if (activeTab.value !== 'dks') return;
  const keyData = JSON.parse(e.dataTransfer.getData('application/json'));
  if (keyData.source === 'display-keyboard') {
    selectedKey.value[index] = {
      value: keyData.value,
      k_rc: keyData.k_rc
    };
  }
};

const updateMatrixFromStateBytes = (stateBytes) => {
  k_rcData.value = Array(4).fill().map(() => Array(4).fill(false));
  for (let virtualKey = 0; virtualKey < 4; virtualKey++) {
    if(stateBytes[virtualKey*3+1] != 0){
      for (let row = virtualKey; row < 4; row++) {
        if(stateBytes[virtualKey*3+1] == stateBytes[row*3+2]){
          k_rcData.value[virtualKey][row] = true;
          break
        }
      }
    }
  }
};


// 添加事件监听器，在鼠标松开时停止绘制
onMounted(() => {
  window.addEventListener('mouseup', stopDrawing);
  window.addEventListener('mousemove', handleMouseMove);
});
onUnmounted(() => {
  window.removeEventListener('mouseup', stopDrawing);
  window.removeEventListener('mousemove', handleMouseMove);
});
const handleMouseMove = (e) => {
  if (isVerticalDrawing.value && startSegment.value !== null) {
    const container = document.querySelector('.vertical-k_rc-container');
    if (container) {
      const rect = container.getBoundingClientRect();
      const y = e.clientY - rect.top;
      const segmentIndex = Math.floor(y / 100);
      
      if (segmentIndex >= 0 && segmentIndex < 4 && segmentIndex > startSegment.value) {
        handleSegmentHover(segmentIndex);
      }
    }
  }
};

// 选择SOCD键
const selectSocdKey = (index) => {
  selectingSocdKeyIndex.value = index;
  ElMessage.info('请从上方键盘选择一个按键');
};

// 移除已选键
const removeKey = (index) => {
  socdKeys.value[index] = null;
};

const getAutoSocdIndex = () => {
  const status1 = countsocd.value[1];
  const status2 = countsocd.value[2];
  if (status1 == undefined) return 0x20;
  if ( status2 == undefined) return 0x21;
  return 0x21;
};

// 应用SOCD设置 - 根据图片修正协议
const applySocd = async () => {
  if (!socdKeys.value[0] || !socdKeys.value[1]) {
    ElMessage.warning('请选择两个按键');
    return;
  }
    let count = getAutoSocdIndex();
    const command = new Uint8Array(32);
    command[0] = 0x37;
    command[1] = 0x38;
    command[2] = 0x31;
    command[3] = count;
    command[4] = 0x7F;
    const row1 = socdKeys.value[0].row;
    const col1 = socdKeys.value[0].col;
    command[5] = (row1 << 5) | col1;
    const row2 = socdKeys.value[1].row;
    const col2 = socdKeys.value[1].col;
    command[6] = (row2 << 5) | col2;
    command[7] = tier.value;
    command[8] = selectedSocdMode.value;
    const stateBytes = command.slice(5, 8)
    await useUserstore.hidDevice.sendReport(0x0, command);
    const response = await waitForResponse();
    if (response && response[0] === 0xAA && response[1] === 0x55) {
      const keyCode1 = `key-${row1}-${col1}`;
      const keyCode2 = `key-${row2}-${col2}`;
      Object.keys(socdStatus.value).forEach(key => {
        if (socdStatus.value[key] === count - 31) {
          delete socdStatus.value[key];
        }
      });
      Object.keys(tierSOCD.value).forEach(key => {
        if (tierSOCD.value[key] === tier.value && 
            (key === keyCode1 || key === keyCode2)) {
          delete tierSOCD.value[key];
        }
      });
      tierSOCD.value[keyCode1] = tier.value
      tierSOCD.value[keyCode2] = tier.value
      countsocd.value[count - 31] = stateBytes;
      socdStatus.value[keyCode2] = count - 31;
      socdStatus.value[keyCode1] = count - 31;
      ElMessage.success('SOCD设置成功');
    }
};

// 清除SOCD设置
const clearSocd = async () => {
  if (!socdKeys.value[0] || !socdKeys.value[1]) {
    ElMessage.warning('请先选择两个按键');
    return;
  }
  try {
    const row1 = socdKeys.value[0].row;
    const col1 = socdKeys.value[0].col;
    const keyCode1 = `key-${row1}-${col1}`;
    const row2 = socdKeys.value[1].row;
    const col2 = socdKeys.value[1].col;
    const keyCode2 = `key-${row2}-${col2}`;
    if (socdStatus.value[keyCode1] === undefined || socdStatus.value[keyCode2] === undefined) {
      ElMessage.warning('该按键并未设SOCD');
      return;
    }
    
    const command = new Uint8Array(32);
    command[0] = 0x37;
    command[1] = 0x38;
    command[2] = 0x32;
    command[3] = socdStatus.value[keyCode1] + 31;
    command[4] = 0xFF;
    command[5] = (row1 << 5) | col1;
    command[6] = (row2 << 5) | col2;
    
    command[7] = tier.value;
    command[8] = 0x00;
    
    await useUserstore.hidDevice.sendReport(0x0, command);
    const response = await waitForResponse();
    
    if (response && response[0] === 0xAA && response[1] === 0x55) {
      const keyCode2 = `key-${row2}-${col2}`;
      countsocd.value[socdStatus.value[keyCode1]] = undefined;
      socdStatus.value[keyCode1] = undefined;
      socdStatus.value[keyCode2] = undefined;
      tierSOCD.value[keyCode1] = undefined;
      tierSOCD.value[keyCode2] = undefined;
      keyboardLayout.value.forEach(row => {
        row.forEach(key => {
          if (key.type === 'key') {
            const keyCode = key.code;
            if (keyCode === keyCode1 || keyCode === keyCode2) {
              key.hasSocd = false;
            }
          }
        });
      });
      
      socdKeys.value = [null, null];
      ElMessage.success('SOCD已清除');
    } else {
      throw new Error('设备响应异常');
    }
  } catch (error) {
    ElMessage.error(`清除SOCD失败: ${error.message}`);
  }
};

const initSocd = async () => {
    let index = 10;
    const command = new Uint8Array(32);
    command[0] = 0x38;
    command[1] = 0x38;
    command[2] = 0x34;
    await useUserstore.hidDevice.sendReport(0x0, command);
    
    while(index > 0){
        index--;
        let response = await waitForResponse();
        if(response[2] === 0xfa){break;}
        if (response && response[0] === 0x28 && response[1] === 0x04 && response[4] === 0x7f) {
            let count = response[3];
            const rowCol1 = response[5];
            const rowCol2 = response[6];
            const layer = response[7];
            const socdType = response[8];
            const row1 = rowCol1 >> 5;
            const col1 = rowCol1 & 0x1F;
            const row2 = rowCol2 >> 5;
            const col2 = rowCol2 & 0x1F;
            const stateBytes = response.slice(5, 9);
            const keyCode1 = `key-${row1}-${col1}`;
            const keyCode2 = `key-${row2}-${col2}`;
            
            countsocd.value[count - 31] = stateBytes;
            socdStatus.value[keyCode1] = count - 31;
            socdStatus.value[keyCode2] = count - 31;
            tierSOCD.value[keyCode1] = layer;
            tierSOCD.value[keyCode2] = layer;
            selectedSocdMode.value = socdType;

            let key1Value = '';
            let key2Value = '';
            for (const row of keyboardLayout.value) {
                for (const key of row) {
                    if (key.type === 'key') {
                        if (key.k_rc[0] === row1 && key.k_rc[1] === col1) {
                            if (key.isCircle && key.values[tier.value] && typeof key.values[tier.value] === 'object') {
                                key1Value = key.values[tier.value].label || '';
                            } else {
                                key1Value = key.values[tier.value] || '';
                            }
                        }
                        if (key.k_rc[0] === row2 && key.k_rc[1] === col2) {
                            if (key.isCircle && key.values[tier.value] && typeof key.values[tier.value] === 'object') {
                                key2Value = key.values[tier.value].label || '';
                            } else {
                                key2Value = key.values[tier.value] || '';
                            }
                        }
                    }
                }
            }
            
            socdKeys.value = [
                { 
                    value: key1Value,
                    k_rc: [row1, col1],
                    row: row1,
                    col: col1
                },
                { 
                    value: key2Value,
                    k_rc: [row2, col2],
                    row: row2,
                    col: col2
                }
            ];
        }
    }
};

const handleSocdKeyClick = (key) => {
    const socdIndex = socdStatus.value[key.code];
    const socdData = countsocd.value[socdIndex];
    selectedSocdMode.value = socdData[3];
    const keyCode1 = socdData[0];
    const keyCode2 = socdData[1];
    const row1 = keyCode1 >> 5;
    const col1 = keyCode1 & 0x1F;
    const row2 = keyCode2 >> 5;
    const col2 = keyCode2 & 0x1F;
    
    let key1Value = '';
    let key2Value = '';
    
    for (const row of keyboardLayout.value) {
        for (const key of row) {
            if (key.type !== 'key') continue;
            const [keyRow, keyCol] = key.k_rc;
            if (keyRow === row1 && keyCol === col1) {
                if (key.isCircle && key.values[tier.value] && typeof key.values[tier.value] === 'object') {
                    key1Value = key.values[tier.value].label || '';
                } else {
                    key1Value = key.values[tier.value] || '';
                }
            }
            if (keyRow === row2 && keyCol === col2) {
                if (key.isCircle && key.values[tier.value] && typeof key.values[tier.value] === 'object') {
                    key2Value = key.values[tier.value].label || '';
                } else {
                    key2Value = key.values[tier.value] || '';
                }
            }
        }
    }
    
    socdKeys.value = [
        { 
            value: key1Value,
            k_rc: [row1, col1],
            row: row1,
            col: col1
        },
        { 
            value: key2Value,
            k_rc: [row2, col2],
            row: row2,
            col: col2
        }
    ];
};

const onSocdDragEnter = (e, index) => {
  e.preventDefault();
  e.target.classList.add('drag-over');
};

// 处理SOCD区域的拖拽离开
const onSocdDragLeave = (e, index) => {
  e.preventDefault();
  e.target.classList.remove('drag-over');
};

const onSocdDrop = (e, index) => {
  e.preventDefault();
  if (activeTab.value !== 'socd') return;
  
  try {
    const keyData = JSON.parse(e.dataTransfer.getData('application/json'));
    if (keyData.source === 'main-keyboard') {
      const otherIndex = index === 0 ? 1 : 0;
      if (socdKeys.value[otherIndex] && 
          socdKeys.value[otherIndex].k_rc.join(',') === keyData.k_rc.join(',')) {
        ElMessage.warning('不能选择相同的键作为SOCD对');
        return;
      }
      let displayValue = keyData.value;
      for (const row of keyboardLayout.value) {
        for (const key of row) {
          if (key.type === 'key' && 
              key.k_rc[0] === keyData.k_rc[0] && 
              key.k_rc[1] === keyData.k_rc[1]) {
            if (key.isCircle && key.values[tier.value] && typeof key.values[tier.value] === 'object') {
              displayValue = key.values[tier.value].label || keyData.value;
            }
            break;
          }
        }
      }
      
      socdKeys.value[index] = {
        value: displayValue,
        k_rc: keyData.k_rc,
        row: keyData.k_rc[0],
        col: keyData.k_rc[1]
      };
      e.target.classList.remove('drag-over');
    }
  } catch (error) {
    console.error('拖拽数据处理错误:', error);
  }
};


// 检查点是否激活
const isPointActive = (index) => {
  return k_rcData.value[index][index] === true;
};
const startConcaveDrawing = (event, pointIndex) => {
  event.preventDefault();
  event.stopPropagation();
  if (!isConcaveDrawing.value) {
    isConcaveDrawing.value = true;
    startConcavePoint.value = pointIndex;
    concaveLines.value = concaveLines.value.filter(line => 
      line.startPoint !== pointIndex
    );
  }
};

// 处理凹形区域的鼠标移动
const handleConcaveMouseMove = (e) => {
  if (isConcaveDrawing.value && startConcavePoint.value !== null) {
    const container = document.querySelector('.concave-k_rc-container');
    if (container) {
      const rect = container.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      let hoverPoint = null;
      if (x < rect.width / 2 && y < rect.height / 2 && startConcavePoint.value !== 0) {
        hoverPoint = 0;
      }
      else if (x < rect.width / 2 && y > rect.height / 2 && startConcavePoint.value !== 1) {
        hoverPoint = 1;
      }
      else if (x > rect.width / 2 && y > rect.height / 2 && startConcavePoint.value !== 2) {
        hoverPoint = 2;
      }
      else if (x > rect.width / 2 && y < rect.height / 2 && startConcavePoint.value !== 3) {
        hoverPoint = 3;
      }
      if (hoverPoint !== null && hoverPoint > startConcavePoint.value) {
        drawConcaveConnection(startConcavePoint.value, hoverPoint);
      }
    }
  }
};

// 绘制凹形连接
const drawConcaveConnection = (startPoint, endPoint) => {
  const points = [
    { x: 100, y: 50 },
    { x: 100, y: 170 },
    { x: 200, y: 170 },
    { x: 200, y: 50 } 
  ];
  concaveLines.value = concaveLines.value.filter(line => 
    line.startPoint !== startPoint
  );
  if (startPoint === 0 && endPoint === 1) {
    dksParams.value.stateBytes[0] = 0;
    dksParams.value.stateBytes[1] = 0x03;
    dksParams.value.stateBytes[5] = 0x03;
    concaveLines.value.push({
      x1: points[0].x,
      y1: points[0].y,
      x2: points[1].x,
      y2: points[1].y-45,
      startPoint: startPoint,
      endPoint: endPoint,
      colorIndex: startPoint
    });
  } 
  if (startPoint === 1 && endPoint === 2) {
    dksParams.value.stateBytes[3] = 0;
    dksParams.value.stateBytes[4] = 0x0c;
    dksParams.value.stateBytes[8] = 0x0c;
    concaveLines.value.push({
      x1: points[1].x,
      y1: points[1].y,
      x2: points[2].x-45,
      y2: points[2].y,
      startPoint: startPoint,
      endPoint: endPoint,
      colorIndex: startPoint
    });
  } 
  if (startPoint === 2 && endPoint === 3) {
    dksParams.value.stateBytes[6] = 0;
    dksParams.value.stateBytes[7] = 0x30;
    dksParams.value.stateBytes[11] = 0x30;
    concaveLines.value.push({
      x1: points[2].x,
      y1: points[2].y,
      x2: points[3].x,
      y2: points[3].y+35,
      startPoint: startPoint,
      endPoint: endPoint,
      colorIndex: startPoint
    });
  }
  if (startPoint === 0 && endPoint === 2) {
    dksParams.value.stateBytes[0] = 0;
    dksParams.value.stateBytes[3] = 0x0c;
    dksParams.value.stateBytes[4] = 0;
    dksParams.value.stateBytes[5] = 0;
    dksParams.value.stateBytes[1] = 0x03
    dksParams.value.stateBytes[8] = 0x03;
    concaveLines.value.push({
      x1: points[0].x,
      y1: points[0].y,
      x2: points[1].x,
      y2: points[1].y,
      startPoint: startPoint,
      endPoint: 1,
      colorIndex: startPoint
    });
    concaveLines.value.push({
      x1: points[1].x,
      y1: points[1].y,
      x2: points[2].x-45,
      y2: points[2].y,
      startPoint: 1,
      endPoint: endPoint,
      colorIndex: startPoint
    });
  }
  if (startPoint === 0 && endPoint === 3) {
    dksParams.value.stateBytes[0] = 0;
    dksParams.value.stateBytes[3] = 0x0c;
    dksParams.value.stateBytes[4] = 0;
    dksParams.value.stateBytes[5] = 0;
    dksParams.value.stateBytes[6] = 0x30;
    dksParams.value.stateBytes[7] = 0;
    dksParams.value.stateBytes[8] = 0;
    dksParams.value.stateBytes[1] = 0x03;
    dksParams.value.stateBytes[11] = 0x03;
    concaveLines.value.push({
      x1: points[0].x,
      y1: points[0].y,
      x2: points[1].x,
      y2: points[1].y,
      startPoint: startPoint,
      endPoint: 1,
      colorIndex: startPoint
    });
    concaveLines.value.push({
      x1: points[1].x,
      y1: points[1].y,
      x2: points[2].x,
      y2: points[2].y,
      startPoint: 1,
      endPoint: 2,
      colorIndex: startPoint
    });
    concaveLines.value.push({
      x1: points[2].x,
      y1: points[2].y,
      x2: points[3].x,
      y2: points[3].y+35,
      startPoint: 2,
      endPoint: endPoint,
      colorIndex: startPoint
    });
  }
  if (startPoint === 1 && endPoint === 3) {
    dksParams.value.stateBytes[3] = 0;
    dksParams.value.stateBytes[6] = 0x30;
    dksParams.value.stateBytes[7] = 0;
    dksParams.value.stateBytes[8] = 0;
    dksParams.value.stateBytes[4] = 0x0c;
    dksParams.value.stateBytes[11] = 0x0c;
    concaveLines.value.push({
      x1: points[1].x,
      y1: points[1].y,
      x2: points[2].x,
      y2: points[2].y,
      startPoint: 1,
      endPoint: 2,
      colorIndex: startPoint
    });
    concaveLines.value.push({
      x1: points[2].x,
      y1: points[2].y,
      x2: points[3].x,
      y2: points[3].y+35,
      startPoint: 2,
      endPoint: endPoint,
      colorIndex: startPoint
    });
  }
  updateMatrixFromConcaveLines();
};

// 根据凹形线段更新矩阵
const updateMatrixFromConcaveLines = () => {
  k_rcData.value = Array(4).fill().map(() => Array(4).fill(false));
  concaveLines.value.forEach(line => {
    const startRow = line.startPoint;
    const endRow = line.endPoint;
    k_rcData.value[startRow][startRow] = true;
    k_rcData.value[endRow][endRow] = true;
    for (let row = startRow; row <= endRow; row++) {
      for (let col = startRow; col <= endRow; col++) {
        if (row !== col) {
          k_rcData.value[row][col] = true;
        }
      }
    }
  });
};

// 停止绘图
const stopDrawing = () => {
  isDrawing.value = false;
  isVerticalDrawing.value = false;
  isConcaveDrawing.value = false;
  startCell.value = null;
  startSegment.value = null;
  startConcavePoint.value = null;
};

// 在mounted中添加事件监听
onMounted(() => {
  window.addEventListener('mouseup', stopDrawing);
  window.addEventListener('mousemove', handleMouseMove);
  window.addEventListener('mousemove', handleConcaveMouseMove);
});

onUnmounted(() => {
  window.removeEventListener('mouseup', stopDrawing);
  window.removeEventListener('mousemove', handleMouseMove);
  window.removeEventListener('mousemove', handleConcaveMouseMove);
});

// 添加MT拖拽放置处理
const onMtDrop = (e, index) => {
  e.preventDefault();
  if (activeTab.value !== 'mt') return;
  
  try {
    const keyData = JSON.parse(e.dataTransfer.getData('application/json'));
    if (keyData.source === 'display-keyboard') {
      mtKeys.value[index] = {
        value: keyData.value,
        rawValue: keyData.rawValue,
        k_rc: keyData.k_rc,
        row: keyData.k_rc ? keyData.k_rc[0] : null,
        col: keyData.k_rc ? keyData.k_rc[1] : null
      };
      e.target.classList.remove('drag-over');
    }
  } catch (error) {
    console.error('拖拽数据处理错误:', error);
  }
};

// 添加MT拖拽事件处理
const onMtDragEnter = (e, index) => {
  e.preventDefault();
  e.target.classList.add('drag-over');
};

const onMtDragLeave = (e, index) => {
  e.preventDefault();
  e.target.classList.remove('drag-over');
};

// 选择MT键
const selectMtKey = (index) => {
  selectingMtKeyIndex.value = index;
  ElMessage.info('请从下方键盘选择一个按键');
};

// 移除已选MT键
const removeMtKey = (index) => {
  mtKeys.value[index] = null;
};

const assignKeyToMt = (key) => {
  if (selectingMtKeyIndex.value !== null && key.type === 'key') {
    mtKeys.value[selectingMtKeyIndex.value] = {
      value: key.value,
      rawValue: key.rawValue,
      k_rc: key.k_rc,
      row: key.k_rc[0],
      col: key.k_rc[1]
    };
    selectingMtKeyIndex.value = null;
  }
};

const getAutoMtIndex = () => {
  const status1 = countmt.value[1];
  const status2 = countmt.value[2];
  if (status1 == undefined) return 0x30;
  if ( status2 == undefined) return 0x31;
  return 0x31;
};

// 应用MT设置
const applyMt = async () => {
  if (!mtKeys.value[0] || !mtKeys.value[1]) {
    ElMessage.warning('请选择两个按键');
    return;
  }
  if (!selectedMtKey.value) {
    ElMessage.warning('请先选择一个MT按键');
    return;
  }
  try {
    let count = getAutoMtIndex();
    const command = new Uint8Array(32);
    command[0] = 0x37;
    command[1] = 0x39;
    command[2] = 0x31;
    command[3] = count;
    command[4] = 0x7F;
    const row = selectedMtKey.value.k_rc[0];
    const col = selectedMtKey.value.k_rc[1];
    command[5] = (row << 5) | col;
    command[6] = tier.value;
    command[7] = mtKeys.value[0].rawValue
    command[8] = mtKeys.value[1].rawValue;
    command[9] = timeMT.value & 0xFF;
    command[10] = (timeMT.value >> 8) & 0xFF;
    await useUserstore.hidDevice.sendReport(0x0, command);
    const stateBytes = command.slice(5, 10)
    const response = await waitForResponse();
    if (response && response[0] === 0xAA && response[1] === 0x55) {
      const keyCode = selectedMtKey.value.code;

      Object.keys(mtStatus.value).forEach(key => {
        if (mtStatus.value[key] === count - 47) {
          delete mtStatus.value[key];
        }
      });
      Object.keys(tierMT.value).forEach(key => {
        if (tierMT.value[key] === tier.value && 
            (key === keyCode)) {
          delete tierMT.value[key];
        }
      });

      mtStatus.value[keyCode] = count - 47;
      countmt.value[count - 47] = stateBytes;
      tierMT.value[keyCode] = tier.value;
      ElMessage.success('MT设置成功');
    } else {
      throw new Error('设备响应异常');
    }
  } catch (error) {
    ElMessage.error(`设置MT失败: ${error.message}`);
  }
};

// 清除MT设置
const clearMt = async () => {
  if (!selectedMtKey.value) {
    ElMessage.warning('请先选择一个MT按键');
    return;
  }
  
  try {
    const row = selectedMtKey.value.k_rc[0];
    const col = selectedMtKey.value.k_rc[1];
    const keyCode = `key-${row}-${col}`;
    if (mtStatus.value[keyCode] == undefined) {
      ElMessage.warning('该按键并未设MT');
      return;
    }
    
    const command = new Uint8Array(32);
    command[0] = 0x37;
    command[1] = 0x39;
    command[2] = 0x32;
    command[3] = mtStatus.value[keyCode] + 47;
    command[4] = 0xFF;
    command[5] = (row << 5) | col;
    
    command[6] = tier.value;
    await useUserstore.hidDevice.sendReport(0x0, command);
    const response = await waitForResponse();
    
    if (response && response[0] === 0xAA && response[1] === 0x55) {
      countmt.value[mtStatus.value[keyCode]] = undefined;
      mtStatus.value[keyCode] = undefined;
      
      
      tierMT.value[keyCode] = undefined;
      ElMessage.success('MT已清除');
    } else {
      throw new Error('设备响应异常');
    }
  } catch (error) {
    ElMessage.error(`清除MT失败: ${error.message}`);
  }
};

const initMt = async () => {
  let index = 10;
  const command = new Uint8Array(32);
  command[0] = 0x38;
  command[1] = 0x38;
  command[2] = 0x35;
  await useUserstore.hidDevice.sendReport(0x0, command);
  
  while(index > 0){
    index--;
    let response = await waitForResponse();
    if(response && response[2] === 0xfa){ break; }
    if (response && response[0] === 0x28 && response[1] === 0x05 && response[4] === 0x7f) {
      let count = response[3];
      const rowCol = response[5];
      const layer = response[6];
      const clickKeycode = response[7];
      const holdKeycode = response[8];
      const holdTime = (response[10] << 8) | response[9];
      
      const row = rowCol >> 5;
      const col = rowCol & 0x1F;
      const keyCode = `key-${row}-${col}`;
      
      for (const row of keyboardLayout.value) {
        for (const key of row) {
          if (key.type === 'key' && !key.isCircle && key.k_rc[0] === row && key.k_rc[1] === col) {
            selectedMtKey.value = {...key};
            key.selected = true;
            break;
          }
        }
      }

      countmt.value[count - 47] = {
        rowCol: rowCol,
        layer: layer,
        clickKeycode: clickKeycode,
        holdKeycode: holdKeycode,
        holdTime: holdTime,
        clickKeyValue: '',
        holdKeyValue: '',
        clickRawValue: clickKeycode,
        holdRawValue: holdKeycode
      };
      
      mtStatus.value[keyCode] = count - 47;
      tierMT.value[keyCode] = layer;
      timeMT.value = holdTime;
      
      let clickKeyValue = '';
      let clickRawValue = clickKeycode;
      for (const row of displayKeyboardLayout.value) {
        for (const key of row) {
          if (key.type === 'key' && key.rawValue === clickKeycode) {
            clickKeyValue = key.value;
            clickRawValue = key.rawValue;
            break;
          }
        }
      }

      let holdKeyValue = '';
      let holdRawValue = holdKeycode;
      for (const row of displayKeyboardLayout.value) {
        for (const key of row) {
          if (key.type === 'key' && key.rawValue === holdKeycode) {
            holdKeyValue = key.value;
            holdRawValue = key.rawValue;
            break;
          }
        }
      }

      countmt.value[count - 47].clickKeyValue = clickKeyValue;
      countmt.value[count - 47].holdKeyValue = holdKeyValue;
      countmt.value[count - 47].clickRawValue = clickRawValue;
      countmt.value[count - 47].holdRawValue = holdRawValue;
      
      mtKeys.value = [
        { 
          value: clickKeyValue || `0x${clickKeycode.toString(16)}`,
          rawValue: clickRawValue,
          k_rc: null,
          row: null,
          col: null
        },
        { 
          value: holdKeyValue || `0x${holdKeycode.toString(16)}`,
          rawValue: holdRawValue,
          k_rc: null,
          row: null,
          col: null
        }
      ];
    }
  }
};

const handleMtKeyClick = (key) => {
    const mtIndex = mtStatus.value[key.code];
    const mtData = countmt.value[mtIndex];
    
    if (!mtData) return;
    
    const clickKeycode = mtData.clickKeycode;
    const holdKeycode = mtData.holdKeycode;
    const holdTime = mtData.holdTime;
    timeMT.value = holdTime;
    let clickKeyValue = mtData.clickKeyValue;
    let clickRawValue = mtData.clickRawValue;
    
    if (!clickKeyValue) {
      for (const row of displayKeyboardLayout.value) {
        for (const displayKey of row) {
          if (displayKey.type === 'key' && displayKey.rawValue === clickKeycode) {
            clickKeyValue = displayKey.value;
            clickRawValue = displayKey.rawValue;
            mtData.clickKeyValue = clickKeyValue;
            mtData.clickRawValue = clickRawValue;
            break;
          }
        }
      }
    }

    let holdKeyValue = mtData.holdKeyValue;
    let holdRawValue = mtData.holdRawValue;
    
    if (!holdKeyValue) {
      for (const row of displayKeyboardLayout.value) {
        for (const displayKey of row) {
          if (displayKey.type === 'key' && displayKey.rawValue === holdKeycode) {
            holdKeyValue = displayKey.value;
            holdRawValue = displayKey.rawValue;
            mtData.holdKeyValue = holdKeyValue;
            mtData.holdRawValue = holdRawValue;
            break;
          }
        }
      }
    }
    
    mtKeys.value[0] = {
      value: clickKeyValue || `0x${clickKeycode.toString(16)}`,
      rawValue: clickRawValue || clickKeycode,
      k_rc: null,
      row: null,
      col: null
    };
    
    mtKeys.value[1] = {
      value: holdKeyValue || `0x${holdKeycode.toString(16)}`,
      rawValue: holdRawValue || holdKeycode,
      k_rc: null,
      row: null,
      col: null
    };
};

// 添加TGL拖拽放置处理
const onTglDrop = (e, index) => {
  e.preventDefault();
  if (activeTab.value !== 'tgl') return;
  
  try {
    const keyData = JSON.parse(e.dataTransfer.getData('application/json'));
    if (keyData.source === 'display-keyboard') {
      tglKeys.value[index] = {
        value: keyData.value,
        rawValue: keyData.rawValue,
        k_rc: keyData.k_rc,
        row: keyData.k_rc ? keyData.k_rc[0] : null,
        col: keyData.k_rc ? keyData.k_rc[1] : null
      };
      e.target.classList.remove('drag-over');
    }
  } catch (error) {
    console.error('拖拽数据处理错误:', error);
  }
};  

// 添加TGL拖拽事件处理
const onTglDragEnter = (e, index) => {
  e.preventDefault();
  e.target.classList.add('drag-over');
};

const onTglDragLeave = (e, index) => {
  e.preventDefault();
  e.target.classList.remove('drag-over');
};

// 选择TGL键
const selectTglKey = (index) => {
  selectingTglKeyIndex.value = index;
  ElMessage.info('请从下方键盘选择一个按键');
};

// 移除已选TGL键
const removeTglKey = (index) => {
  tglKeys.value[index] = null;
};

const assignKeyToTgl = (key) => {
  if (selectingTglKeyIndex.value !== null && key.type === 'key') {
    tglKeys.value[selectingTglKeyIndex.value] = {
      value: key.value,
      rawValue: key.rawValue,
      k_rc: key.k_rc,
      row: key.k_rc[0],
      col: key.k_rc[1]
    };
    selectingTglKeyIndex.value = null;
  }
};

const getAutoTglIndex = () => {
  const status1 = counttgl.value[1];
  const status2 = counttgl.value[2];
  if (status1 == undefined) return 0x40;
  if ( status2 == undefined) return 0x41;
  return 0x41;
};

// 应用TGL设置
const applyTgl = async () => {
  if (!tglKeys.value[0]) {
    ElMessage.warning('请选择一个按键');
    return;
  }
  if (!selectedTglKey.value) {
    ElMessage.warning('请先选择一个TGL按键');
    return;
  }
  try {
    let count = getAutoTglIndex();
    const command = new Uint8Array(32);
    command[0] = 0x37;
    command[1] = 0x3A;
    command[2] = 0x31;
    command[3] = count;
    command[4] = 0x7F;
    const row = selectedTglKey.value.k_rc[0];
    const col = selectedTglKey.value.k_rc[1];
    command[5] = (row << 5) | col;
    command[6] = tier.value;
    command[7] = tglKeys.value[0].rawValue;
    command[8] =  timeTGL.value & 0xFF;
    command[9] =  (timeTGL.value >> 8) & 0xFF;
    const stateBytes = command.slice(5, 9);
    await useUserstore.hidDevice.sendReport(0x0, command);
    const response = await waitForResponse();
    
    if (response && response[0] === 0xAA && response[1] === 0x55) {
      const keyCode = selectedTglKey.value.code;
      Object.keys(tglStatus.value).forEach(key => {
        if (tglStatus.value[key] === count - 63) {
          delete tglStatus.value[key];
        }
      });
      Object.keys(tierTGL.value).forEach(key => {
        if (tierTGL.value[key] === tier.value && 
            (key === keyCode )) {
          delete tierTGL.value[key];
        }
      });
      counttgl.value[count - 63] = stateBytes;
      tglStatus.value[keyCode] = count - 63;
      tierTGL.value[keyCode] = tier.value;
      ElMessage.success('TGL设置成功');
    } else {
      throw new Error('设备响应异常');
    }
  } catch (error) {
    ElMessage.error(`设置TGL失败: ${error.message}`);
  }
};

// 清除TGL设置
const clearTgl = async () => {
  if (!selectedTglKey.value) {
    ElMessage.warning('请先选择一个TGL按键');
    return;
  }
  
  try {
    const row = selectedTglKey.value.k_rc[0];
    const col = selectedTglKey.value.k_rc[1];
    const keyCode = `key-${row}-${col}`;
    if (tglStatus.value[keyCode] == undefined) {
      ElMessage.warning('该按键并未设TGL');
      return;
    }
    
    const command = new Uint8Array(32);
    command[0] = 0x37;
    command[1] = 0x3A;
    command[2] = 0x32;
    command[3] = tglStatus.value[keyCode] + 63;
    command[4] = 0xFF;
    command[5] = (row << 5) | col;0
    command[6] = tier.value;
    await useUserstore.hidDevice.sendReport(0x0, command);
    
    const response = await waitForResponse();
    
    if (response && response[0] === 0xAA && response[1] === 0x55) {
      counttgl.value[tglStatus.value[keyCode]] = undefined
      tglStatus.value[keyCode] = undefined;
      tierTGL.value[keyCode] = undefined;
      ElMessage.success('TGL已清除');
    } else {
      throw new Error('设备响应异常');
    }
  } catch (error) {
    ElMessage.error(`清除TGL失败: ${error.message}`);
  }
};

const initTgl = async () => {
  let index = 10;
  const command = new Uint8Array(32);
  command[0] = 0x38;
  command[1] = 0x38;
  command[2] = 0x36;
  await useUserstore.hidDevice.sendReport(0x0, command);
  
  while(index > 0){
    index--;
    let response = await waitForResponse();
    if(response && response[2] === 0xfa){ break; }
    
    if (response && response[0] === 0x28 && response[1] === 0x06 && response[4] === 0x7f) {
      let count = response[3];
      const rowCol = response[5];
      const layer = response[6];
      const tglKeycode = response[7];
      const holdTime = (response[9] << 8) | response[8];
      const row = rowCol >> 5;
      const col = rowCol & 0x1F;
      const keyCode = `key-${row}-${col}`;
      
      for (const row of keyboardLayout.value) {
        for (const key of row) {
          if (key.type === 'key' && !key.isCircle && key.k_rc[0] === row && key.k_rc[1] === col) {
            selectedTglKey.value = {...key};
            key.selected = true;
            break;
          }
        }
      }

      counttgl.value[count - 63] = {
        rowCol: rowCol,
        layer: layer,
        tglKeycode: tglKeycode,
        holdTime: holdTime,
        tglKeyValue: '',
        tglRawValue: tglKeycode
      };
      
      tglStatus.value[keyCode] = count - 63;
      tierTGL.value[keyCode] = layer;
      timeTGL.value = holdTime;

      let tglKeyValue = '';
      let tglRawValue = tglKeycode;
      for (const row of displayKeyboardLayout.value) {
        for (const key of row) {
          if (key.type === 'key' && key.rawValue === tglKeycode) {
            tglKeyValue = key.value;
            tglRawValue = key.rawValue;
            break;
          }
        }
      }
      
      counttgl.value[count - 63].tglKeyValue = tglKeyValue;
      counttgl.value[count - 63].tglRawValue = tglRawValue;

      tglKeys.value = [
        { 
          value: tglKeyValue || `0x${tglKeycode.toString(16)}`,
          rawValue: tglRawValue,
          k_rc: null,
          row: null,
          col: null
        }
      ];
    }
  }
};

const handleTglKeyClick = (key) => {
    const tglIndex = tglStatus.value[key.code];
    const tglData = counttgl.value[tglIndex];
    if (!tglData) return;
    const tglKeycode = tglData.tglKeycode;
    const holdTime = tglData.holdTime;
    
    timeTGL.value = holdTime;

    let tglKeyValue = tglData.tglKeyValue;
    let tglRawValue = tglData.tglRawValue;

    if (!tglKeyValue) {
      for (const row of displayKeyboardLayout.value) {
        for (const displayKey of row) {
          if (displayKey.type === 'key' && displayKey.rawValue === tglKeycode) {
            tglKeyValue = displayKey.value;
            tglRawValue = displayKey.rawValue;
            tglData.tglKeyValue = tglKeyValue;
            tglData.tglRawValue = tglRawValue;
            break;
          }
        }
      }
    } 
    
    tglKeys.value[0] = {
      value: tglKeyValue || `0x${tglKeycode.toString(16)}`,
      rawValue: tglRawValue || tglKeycode,
      k_rc: null,
      row: null,
      col: null
    };
};

const isSocdKeyHighlighted = (key) => {
  if (!socdKeys.value[0] || !socdKeys.value[1]) return false;
  
  const keyMatrix = key.k_rc.join(',');
  return socdKeys.value.some(socdKey => 
    socdKey && socdKey.k_rc.join(',') === keyMatrix
  );
};

// RS拖拽放置处理
const onRsDrop = (e, index) => {
  e.preventDefault();
  e.stopPropagation();
  if (activeTab.value !== 'rs') return;
  try {
    const keyData = JSON.parse(e.dataTransfer.getData('application/json'));
    const otherIndex = index === 0 ? 1 : 0;
    if (rsKeys.value[otherIndex] && 
        rsKeys.value[otherIndex].k_rc && 
        rsKeys.value[otherIndex].k_rc.join(',') === keyData.k_rc.join(',')) {
      ElMessage.warning('不能选择相同的键作为RS对');
      return;
    }
    
    let displayValue = keyData.value;
    let rawValue = keyData.rawValue;

    if (keyData.source === 'main-keyboard') {
      for (const row of displayKeyboardLayout.value) {
        for (const displayKey of row) {
          if (displayKey.type === 'key' && displayKey.value === keyData.value) {
            rawValue = displayKey.rawValue;
            break;
          }
        }
        if (rawValue) break;
      }

      for (const row of keyboardLayout.value) {
        for (const key of row) {
          if (key.type === 'key' && !key.isCircle &&
              key.k_rc[0] === keyData.k_rc[0] && 
              key.k_rc[1] === keyData.k_rc[1]) {
            displayValue = key.values[tier.value] || keyData.value;
            break;
          }
        }
      }
    }
    
      rsKeys.value[index] = {
        value: displayValue,
        rawValue: rawValue || 0,
        k_rc: keyData.k_rc,
        row: keyData.k_rc[0],
        col: keyData.k_rc[1]
      };
      e.target.classList.remove('drag-over');
  } catch (error) {
    ElMessage.error('拖拽失败，请重试');
  }
};

// RS拖拽事件处理
const onRsDragEnter = (e, index) => {
  e.preventDefault();
  e.target.classList.add('drag-over');
};

const onRsDragLeave = (e, index) => {
  e.preventDefault();
  e.target.classList.remove('drag-over');
};

// 选择RS键
const selectRsKey = (index) => {
  selectingRsKeyIndex.value = index;
  ElMessage.info('请从下方键盘选择一个按键');
};

// 移除已选RS键
const removeRsKey = (index) => {
  rsKeys.value[index] = null;
};

const assignKeyToRs = (key) => {
  if (selectingRsKeyIndex.value !== null && key.type === 'key') {
    const otherIndex = selectingRsKeyIndex.value === 0 ? 1 : 0;
    if (rsKeys.value[otherIndex] && 
        rsKeys.value[otherIndex].k_rc.join(',') === key.k_rc.join(',')) {
      ElMessage.warning('不能选择相同的键作为RS对');
      return;
    }
    
    rsKeys.value[selectingRsKeyIndex.value] = {
      value: key.value,
      rawValue: key.rawValue,
      k_rc: key.k_rc,
      row: key.k_rc[0],
      col: key.k_rc[1]
    };
    selectingRsKeyIndex.value = null;
  }
};

// 获取自动RS索引
const getAutoRsIndex = () => {
  const status1 = countrs.value[1];
  const status2 = countrs.value[2];
  if (status1 == undefined) return 0x50;
  if (status2 == undefined) return 0x51;
  return 0x51;
};

// 应用RS设置
const applyRs = async () => {
  if (!rsKeys.value[0] || !rsKeys.value[1]) {
    ElMessage.warning('请选择两个按键');
    return;
  }
  
  try {
    let count = getAutoRsIndex();
    const command = new Uint8Array(32);
    command[0] = 0x37;
    command[1] = 0x3B;
    command[2] = 0x31;
    command[3] = count;
    command[4] = 0x7F;
    const row1 = rsKeys.value[0].row;
    const col1 = rsKeys.value[0].col;
    command[5] = (row1 << 5) | col1;
    const row2 = rsKeys.value[1].row;
    const col2 = rsKeys.value[1].col;
    command[6] = (row2 << 5) | col2;
    command[7] = tier.value;
    const triggerDistanceValue = Math.round(rsTriggerDistance.value * 1000);
    command[8] = triggerDistanceValue & 0xFF;
    command[9] = (triggerDistanceValue >> 8) & 0xFF;
    command[10] = rsEnableRT.value ? 0x01 : 0x00;
    for (let i = 11; i < 32; i++) {
      command[i] = 0x00;
    }
    
    const stateBytes = command.slice(5, 11);
    await useUserstore.hidDevice.sendReport(0x0, command);
    const response = await waitForResponse();
    
    if (response && response[0] === 0xAA && response[1] === 0x55) {
      const keyCode1 = `key-${row1}-${col1}`;
      const keyCode2 = `key-${row2}-${col2}`;
      Object.keys(rsStatus.value).forEach(key => {
        if (rsStatus.value[key] === count - 79) {
          delete rsStatus.value[key];
        }
      });
      
      Object.keys(tierRS.value).forEach(key => {
        if (tierRS.value[key] === tier.value && 
            (key === keyCode1 || key === keyCode2)) {
          delete tierRS.value[key];
        }
      });
      tierRS.value[keyCode1] = tier.value;
      tierRS.value[keyCode2] = tier.value;
      countrs.value[count - 79] = stateBytes;
      rsStatus.value[keyCode1] = count - 79;
      rsStatus.value[keyCode2] = count - 79;
      ElMessage.success('RS设置成功');
    } else {
      throw new Error('设备响应异常');
    }
  } catch (error) {
    ElMessage.error(`设置RS失败: ${error.message}`);
  }
};

// 清除RS设置
const clearRs = async () => {
  if (!rsKeys.value[0] || !rsKeys.value[1]) {
    ElMessage.warning('请先选择两个按键');
    return;
  }
  
  try {
    const row1 = rsKeys.value[0].row;
    const col1 = rsKeys.value[0].col;
    const keyCode1 = `key-${row1}-${col1}`;
    const row2 = rsKeys.value[1].row;
    const col2 = rsKeys.value[1].col;
    const keyCode2 = `key-${row2}-${col2}`;
    
    if (rsStatus.value[keyCode1] === undefined || rsStatus.value[keyCode2] === undefined) {
      ElMessage.warning('该按键并未设RS');
      return;
    }
    
    const command = new Uint8Array(32);
    command[0] = 0x37;
    command[1] = 0x3B;
    command[2] = 0x32;
    command[3] = rsStatus.value[keyCode1] + 79;
    command[4] = 0xFF;
    command[5] = (row1 << 5) | col1;
    command[6] = (row2 << 5) | col2;
    command[7] = tier.value;
    for (let i = 8; i < 32; i++) {
      command[i] = 0x00;
    }
    
    await useUserstore.hidDevice.sendReport(0x0, command);
    const response = await waitForResponse();
    
    if (response && response[0] === 0xAA && response[1] === 0x55) {
      countrs.value[rsStatus.value[keyCode1]] = undefined;
      rsStatus.value[keyCode1] = undefined;
      rsStatus.value[keyCode2] = undefined;
      tierRS.value[keyCode1] = undefined;
      tierRS.value[keyCode2] = undefined;
      
      rsKeys.value = [null, null];
      ElMessage.success('RS已清除');
    } else {
      throw new Error('设备响应异常');
    }
  } catch (error) {
    ElMessage.error(`清除RS失败: ${error.message}`);
  }
};

// 初始化RS
const initRs = async () => {
  let index = 10;
  const command = new Uint8Array(32);
  command[0] = 0x38;
  command[1] = 0x38;
  command[2] = 0x37;
  
  await useUserstore.hidDevice.sendReport(0x0, command);
  
  while(index > 0){
    index--;
    let response = await waitForResponse();
    if(response && response[2] === 0xfa){ break; }
    
    if (response && response[0] === 0x28 && response[1] === 0x07 && response[4] === 0x7f) {
      let count = response[3];
      const rowCol1 = response[5];
      const rowCol2 = response[6];
      const layer = response[7];
      const triggerDistanceRaw = (response[9] << 8) | response[8];
      const triggerDistance = triggerDistanceRaw / 1000;
      const enableRT = response[10] === 0x01;
      const row1 = rowCol1 >> 5;
      const col1 = rowCol1 & 0x1F;
      const row2 = rowCol2 >> 5;
      const col2 = rowCol2 & 0x1F;
      
      const stateBytes = response.slice(5, 12);
      const keyCode1 = `key-${row1}-${col1}`;
      const keyCode2 = `key-${row2}-${col2}`;
      let key1Value = '';
      let key2Value = '';
      let key1RawValue = null;
      let key2RawValue = null;
      
      for (const row of keyboardLayout.value) {
        for (const key of row) {
          if (key.type === 'key') {
            if (!key.isCircle && key.k_rc[0] === row1 && key.k_rc[1] === col1) {
              key1Value = key.values[tier.value] || '';
              key1RawValue = key.rawValue;
            }
            if (!key.isCircle && key.k_rc[0] === row2 && key.k_rc[1] === col2) {
              key2Value = key.values[tier.value] || '';
              key2RawValue = key.rawValue;
            }
          }
        }
      }
      countrs.value[count - 79] = {
        key1: { row: row1, col: col1 },
        key2: { row: row2, col: col2 },
        key1Value: key1Value,
        key2Value: key2Value,
        key1RawValue: key1RawValue,
        key2RawValue: key2RawValue,
        layer: layer,
        triggerDistance: triggerDistance,
        enableRT: enableRT
      };
      
      rsStatus.value[keyCode1] = count - 79;
      rsStatus.value[keyCode2] = count - 79;
      tierRS.value[keyCode1] = layer;
      tierRS.value[keyCode2] = layer;
      
      rsKeys.value = [
        { 
          value: key1Value,
          rawValue: key1RawValue,
          k_rc: [row1, col1],
          row: row1,
          col: col1
        },
        { 
          value: key2Value,
          rawValue: key2RawValue,
          k_rc: [row2, col2],
          row: row2,
          col: col2
        }
      ];
      rsTriggerDistance.value = triggerDistance;
      rsEnableRT.value = enableRT;
    }
  }
};

const handleRsKeyClick = (key) => {
  const rsIndex = rsStatus.value[key.code];
  const rsData = countrs.value[rsIndex];
  
  if (!rsData) return;
  
  const { key1, key2, key1Value, key2Value, key1RawValue, key2RawValue, layer, triggerDistance, enableRT } = rsData;
  
  rsTriggerDistance.value = triggerDistance;
  rsEnableRT.value = enableRT;
  
  const row1 = key1.row;
  const col1 = key1.col;
  const row2 = key2.row;
  const col2 = key2.col;
  rsKeys.value = [
    { 
      value: key1Value,
      rawValue: key1RawValue,
      k_rc: [row1, col1],
      row: row1,
      col: col1
    },
    { 
      value: key2Value,
      rawValue: key2RawValue,
      k_rc: [row2, col2],
      row: row2,
      col: col2
    }
  ];
  
  keyboardLayout.value.forEach(row => {
    row.forEach(mainKey => {
      if (mainKey.type === 'key' && !mainKey.isCircle) {
        if ((mainKey.k_rc[0] === row1 && mainKey.k_rc[1] === col1) ||
            (mainKey.k_rc[0] === row2 && mainKey.k_rc[1] === col2)) {
          mainKey.selected = true;
        } else {
          mainKey.selected = false;
        }
      }
    });
  });
};

// 查询键盘支持的轴体类型
const fetchSupportedAxes = async (forceRefresh = false) => {
  const now = Date.now();
  if (!forceRefresh && axisTypes.value.length > 0 && (now - lastFetchTime) < FETCH_COOLDOWN) {
    return;
  }

  if (isFetchingAxes.value) {
    return new Promise((resolve) => {
      const checkInterval = setInterval(() => {
        if (!isFetchingAxes.value) {
          clearInterval(checkInterval);
          resolve();
        }
      }, 100);
    });
  }
  
  if (!useUserstore.hidDevice || !useUserstore.hidDevice.opened) {
    axisTypes.value = [];
    return;
  }
  
  isFetchingAxes.value = true;
  
  try {
    const command = new Uint8Array(32);
    command[0] = 0x38;
    command[1] = 0x38;
    command[2] = 0x38;
    
    await useUserstore.hidDevice.sendReport(0x0, command);
    let response = await waitForResponse(2000);
    let tryCount = 5;
    while (tryCount > 0 && !(response && response[0] === 0xAA && response[1] === 0x55)) {
      response = await waitForResponse(2000);
      tryCount--;
    }
    
    if (tryCount === 0) {
      axisTypes.value = [];
      lastFetchTime = Date.now();
      isFetchingAxes.value = false;
      return;
    }
  
    const dataResponse = await waitForResponse(2000);
    if (dataResponse && dataResponse[0] === 0x28 && dataResponse[1] === 0x08) {
      const axisIds = [];
      for (let i = 2; i <= 11; i++) {
        const axisId = dataResponse[i];
        if (axisId === 0xFF) {
          break;
        }
        if (axisId !== 0x00 && axisId !== 0xFF) {
          axisIds.push(axisId);
        }
      }
      
      if (axisIds.length > 0) {
        const supportedAxes = [];
        for (const id of axisIds) {
          const axisInfo = axisMapping[id];
          if (axisInfo) {
            supportedAxes.push({
              id: id,
              name: axisInfo.name,
              color: axisInfo.color,
              max: axisInfo.max
            });
          } else {
            supportedAxes.push({
              id: id,
              name: `轴体(0x${id.toString(16)})`,
              color: '#CCCCCC',
              max: 3.3
            });
          }
        }
        axisTypes.value = sortAxisTypes(supportedAxes);
        lastFetchTime = Date.now();
        isFetchingAxes.value = false;
        return;
      }
    }
    axisTypes.value = [];
    lastFetchTime = Date.now();
  } catch (error) {
    //console.error('查询轴体类型失败:', error);
    axisTypes.value = [];
  } finally {
    isFetchingAxes.value = false;
  }
};

// 对轴体列表进行排序
const sortAxisTypes = (axes) => {
  return [...axes].sort((a, b) => {
    const indexA = axisDisplayOrder.indexOf(a.id);
    const indexB = axisDisplayOrder.indexOf(b.id);
    if (indexA === -1 && indexB === -1) return 0;
    if (indexA === -1) return 1;
    if (indexB === -1) return -1;
    return indexA - indexB;
  });
};

</script>

<style scoped>
.keyboard-tester {
  font-family: Arial, sans-serif;
  margin: 0 auto;
  outline: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  background-color: #121212;
}

.under{
  width: 100%;
  display: flex;
}

.nav {
  margin-top: 15px;
  margin-left: 10px;
  align-items: center;
  margin-bottom: -40px;
  flex-wrap: wrap;
  white-space: nowrap;
  span{
    font-size: 20px;
    font-weight: bolder;
    color: #FDFDFD;
  }
}

.keyboard-container {
  margin-top: 10px;
  display: flex;
  flex-direction: column;
  width: 100%;
  gap: 8px;
  align-items: center;
}

.keyboard-row {
  display: flex;
  justify-content: left;
  width: v-bind('maxRowWidth + "px"');
}

.key {
  position: relative;
  margin-right: 4px;
  background-color: #f8f8f8;
  border: 1px solid #a6bfff;
  border-radius: 4px;
  display: flex;
  color: white;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
  cursor: pointer;
}

.key.active {
  background-color: #73c1f1;
  transform: translateY(2px);
  box-shadow: 0 1px 0 #222;
  border-color: #91d5ff;
}

.nav_Select{
  width: 80px;
  margin-left: 10px; 
  margin-top: -4px;
}

.key-label {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 4px;
  padding: 2px 4px;
  font-size: 10px;
}

.keyboard-container .key-value {
  font-size: 14px;
  margin-top: 2px;
  font-weight: bold;
}

.status{
  height: 38vh;
  text-align: left;
  justify-content: center;
  gap: 2px;
  margin-top: 10px;
  background-color: #333;
  color: white;
  width: 100%;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.tab-buttons button {
  user-select: none;
  padding: 10px 20px;
  background-color: transparent;
  color: #ccc;
  border: none;
  cursor: pointer;
  font-weight: bold;
  transition: all 0.3s;
  border-bottom: 2px solid #ccc;
}

.tab-buttons button.active {
  color: white;
  background-color: #555;
  border-bottom: 2px solid #30a9f5;
}

.tab-content {
  padding: 15px;
}


.switch-content {
  display: flex;
  height: 100%;
}

.button-group {
  display: flex;
  flex-direction: column;
  width: 30%;
  padding-right: 15px;
  gap: 15px;
}

.axis-button {
  padding: 12px;
  background-color: #444;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: background-color 0.3s;
  text-align: center;
}

.axis-button:hover {
  background-color: #555;
}

.save-button {
  background-color: #1e81b0;
}

.save-button:hover {
  background-color: #16658a;
}

.axis-selection {
  padding-left: 15px;
  margin-top: -15px;
}

.axiser-selection {
  display: flex; 
  width: 70%;
  padding: 15px;
  border-left: 1px solid #555;
}

.selection1{
  border-right: 1px solid #555;
  padding-left: 40px;
  margin-top: -20px;
  padding-right: 40px;
  display: grid;
  h3{
    font-size: 18px;
  }
  .switchselect{
    display: flex;
    margin-top: -10px;
    margin-left: -75px;
    span{
      margin-top: 5px;
    }
  }
}

.selection2{
  display: flex;
  padding-left: 15px;
  img{
    height: 100px;
    height: 100px;
  }
  label{
    width: 100px;
    margin-top: 30px;
    margin-left: 20px;
  }
}

.axis-options {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  margin-top: 15px;
}

.axis-option {
  display: flex;
  flex-direction: column;
  align-items: center;
  cursor: pointer;
  padding: 10px;
  border-radius: 6px;
  transition: all 0.3s;
}

.axis-option.selected {
  background-color: #555;
  box-shadow: 0 0 0 2px #30a9f5;
}

.axis-color {
  width: 60px;
  height: 60px;
  border-radius: 10%;
  margin-bottom: 8px;
}

.axis-name {
  font-size: 14px;
}

/* 添加键盘按键选中样式 */
.key.axisSelected {
  box-shadow: 0 0 0 3px #ff6600;
}  

.key-params {
  font-size: 8px;
  line-height: 1.1;
  margin-top: 2px;
}

/* 调整键标签布局 */
.key-label {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 4px;
  padding: 2px 4px;
}


.key-params {
  position: absolute;
  width: 100%;
  height: 100%;
  top: 0;
  left: 0;
  pointer-events: none; /* 防止点击参数时干扰按键点击 */
}

/* 非RT模式：单个参数样式 */
.single-param {
  position: absolute;
  color: #27defe; /* 绿色字体 */
  font-size: 10px; /* 小字体 */
  font-weight: bold;
  text-shadow: 0 0 2px rgba(0, 0, 0, 0.7); /* 添加文字阴影提高可读性 */
}

.top-center {
  top: 5px;
  left: 50%;
  transform: translateX(-50%);
}

/* RT模式：四个参数样式 */
.multi-param {
  position: absolute;
  color: #27defe; /* 绿色字体 */
  font-size: 9px; /* 更小的字体 */
  font-weight: bold;
  text-shadow: 0 0 2px rgba(0, 0, 0, 0.7); /* 添加文字阴影提高可读性 */
}

.top-left {
  top: 3px;
  left: 3px;
}

.top-right {
  top: 3px;
  right: 3px;
}

.bottom-left {
  bottom: 3px;
  left: 3px;
}

.bottom-right {
  bottom: 3px;
  right: 3px;
}

/* 调整键值显示位置 */
.key-value {
  position: relative;
  z-index: 1; /* 确保键值显示在参数上方 */
}

.calibration-params {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
}

.calibration-top {
  position: absolute;
  top: 1px;
  color: #27defe; /* 绿色字体 */
  font-size: 10px;
  font-weight: bold;
  text-shadow: 0 0 2px rgba(0, 0, 0, 0.7);
}

.calibration-bottom,.dks-indicator {
  position: absolute;
  bottom: 1px;
  color: #27defe; /* 绿色字体 */
  font-size: 10px;
  font-weight: bold;
  text-shadow: 0 0 2px rgba(0, 0, 0, 0.7);
}

.key-value {
  position: relative;
  z-index: 1;
}

.key.calibrating {
  animation: pulse 1.5s infinite;
  background-color: #444 !important; /* 校准中的蓝色 */
}

@keyframes pulse {
  0% { transform: scale(1); }
  50% { transform: scale(1.2); }
  100% { transform: scale(1); }
}

.key.calibrated {
  background-color: #27defe !important; /* 校准成功的绿色 */
}

.calibration-button {
  padding: 15px 30px;
  font-size: 18px;
  font-weight: bold;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
  text-align: center;
  width: 200px; /* 设置固定宽度 */
  margin: 20px auto; /* 居中显示 */
  display: block; /* 块级元素 */
}

.start-calibration {
  background-color: #13ce66; /* 绿色 */
  color: white;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
}

.save-calibration {
  background-color: #1e81b0; /* 蓝色 */
  color: white;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
}

.start-calibration:hover {
  background-color: #0fa958;
  transform: translateY(-2px);
  box-shadow: 0 6px 12px rgba(0, 0, 0, 0.3);
}

.save-calibration:hover {
  background-color: #16658a;
  transform: translateY(-2px);
  box-shadow: 0 6px 12px rgba(0, 0, 0, 0.3);
}

.calibration-progress {
  text-align: center;
  font-size: 16px;
  color: #ff9900;
  margin-top: 15px;
  font-weight: bold;
}


/* 添加DKS键盘样式 */
.dks-keyboard-popup {
  width: 100%;
}

.dks-keyboard-popup .status {
  height: 100%;
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 20px;
  color: white;
  width: 100%;
}

.dks-keyboard-popup .seleters {
  position: absolute;
  display: flex;
  top: 0;
  left: 0;
  align-items: flex-start;
  padding: 10px 0px;
}

.dks-keyboard-popup .radio-group {
  display: flex;
  gap: 12px;
}

.dks-keyboard-popup .keyboard-display {
  width: 100%;
  height: 100%;
}

.dks-keyboard-popup .keyboard-row_under {
  display: flex;
  position: relative;
  height: v-bind('baseKeyHeight_under + "px"');
  align-items: flex-start;
  margin-bottom: 8px;
  justify-content: flex-start;
}

.dks-keyboard-popup .keyboard-display .key {
  position: relative;
  margin-right: 4px;
  background-color: #f8f8f8;
  border: 1px solid #a6bfff;
  border-radius: 4px;
  display: flex;
  color: white;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
  cursor: pointer;
  flex-shrink: 0;
}

.dks-keyboard-popup .keyboard-display .key.active {
  background-color: #73c1f1;
  transform: translateY(2px);
  box-shadow: 0 1px 0 #222;
  border-color: #91d5ff;
}

.dks-keyboard-popup .keyboard-display .key.selected {
  box-shadow: 0 0 0 3px #73c1f1;
  z-index: 10;
  transform: scale(1.05);
}

.dks-keyboard-popup .keyboard-display .key-label {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2px;
  font-size: 12px;
  word-break: break-word;
  text-align: center;
}

.dks-keyboard-popup .keyboard-display .key-value {
  font-size: 14px;
  font-size: 10px;
  color: #fff;
}
.left-cavnos {
  display: flex;
  width: 30%;
  padding-top: 5px;
  border-radius: 8px;
  height: 100%;
  box-sizing: border-box;
}

.dks-k_rc-container h3 {
  margin-top: -10px;
  color: #fff;
  text-align: center;
  margin-bottom: 15px;
  font-size: 16px;
}

.key[draggable="true"] {
  cursor: grab;
  transition: all 0.2s ease;
}

.key[draggable="true"]:active {
  cursor: grabbing;
  transform: scale(0.95);
}

/* 添加拖拽时的视觉效果 */
.dks-keyboard-popup .keyboard-display .key:active[draggable="true"] {
  opacity: 0.7;
  transform: scale(0.95);
}

.k_rc-grid {
  display: flex;
}

.property-label {
  color: #ccc;
  font-size: 12px;
  margin-top: 6px;
  height: 40px;
  width: 60px;
  text-align: center;
}

.k_rc-cells {
  position: relative;
  flex-grow: 1;
}

.k_rc-row {
  display: flex;
  margin-bottom: 4px;
}

.k_rc-cell {
  width: 40px;
  height: 40px;
  user-select: none;
  margin-right: 4px;
  background-color: #444;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  position: relative;
  transition: all 0.2s ease;
}

.k_rc-cell:hover {
  background-color: #555;
}

.k_rc-cell.active {
  background-color: #3a3a3a;
}

.k_rc-cell.active .cell-circle {
  background-color: #73c1f1;
  box-shadow: 0 0 8px rgba(115, 193, 241, 0.7);
  animation: pulse 0.5s ease-out;
}

.cell-circle {
  width: 20px; /* 变小了 */
  height: 20px; /* 变小了 */
  border-radius: 50%;
  background-color: #666;
  transition: all 0.2s ease;
}

.lines-layer {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.k_rc-controls {
  margin-left: -20px;
  margin-right: 20px;
}

.k_rc-btn {
  padding: 8px 12px;
  margin-top: 10px;
  margin-left: 20px;
  width: 100px;
  background-color: #444;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.3s;
  font-size: 12px;
}

.k_rc-btn:hover {
  background-color: #555;
}

.save-btn {
  background-color: #1e81b0;
}

.save-btn:hover {
  background-color: #16658a;
}

.key.selected-for-left {
  background-color: #179bed !important;
  transform: scale(1.05);
  box-shadow: 0 0 20px rgba(115, 193, 241, 0.7);
  z-index: 10;
}


.vertical-k_rc-container {
  position: relative;
  width: 120px;
  height: 400px;
  margin-left: 20px;
}

.vertical-line {
  position: absolute;
  left: 50px;
  top: 0;
  width: 40px;
  height: 100%;
  border: 1px solid #ccc;
  background: rgba(148, 148, 148, 0.2);
  border-radius: 60px;
  z-index: 1; /* 确保背景在最下层 */
}

.line-segment {
  position: absolute;
  width: 120px;
  height: 100px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  transition: all 0.3s ease;
  padding: 0 10px;
  user-select: none;
  z-index: 3; /* 确保分段内容在线条上方 */
}

.line-segment:nth-child(1) { top: 0; }
.line-segment:nth-child(2) { top: 100px; }
.line-segment:nth-child(3) { top: 200px; }
.line-segment:nth-child(4) { top: 300px; }

.segment-circle {
  margin-left: 0px;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background-color: #666;
  transition: all 0.3s ease;
  flex-shrink: 0;
  border: 3px solid transparent;
  position: relative;
  z-index: 4;
}

.line-segment.active .segment-circle {
  box-shadow: 0 0 12px currentColor;
  border: 3px solid white;
  animation: pulse 10s infinite;
}

.line-segment:not(.active) .segment-circle {
  box-shadow: none;
  border: 3px solid transparent;
}

.line-segment:nth-child(1) .segment-circle {
  background-color: #ff6b6b;
}
.line-segment:nth-child(2) .segment-circle {
  background-color: #4ecdc4;
}
.line-segment:nth-child(3) .segment-circle {
  background-color: #ffe66d;
}
.line-segment:nth-child(4) .segment-circle {
  background-color: #6b5b95;
}

/* 激活状态的颜色加深 */
.line-segment:nth-child(1).active .segment-circle {
  background-color: #ff4757;
}
.line-segment:nth-child(2).active .segment-circle {
  background-color: #2bcbba;
}
.line-segment:nth-child(3).active .segment-circle {
  background-color: #ffd32a;
}
.line-segment:nth-child(4).active .segment-circle {
  background-color: #546de5;
}

@keyframes pulse {
  0% { transform: scale(1); }
  50% { transform: scale(1.1); }
  100% { transform: scale(1); }
}

.segment-label {
  position: absolute;
  left: 45px;
  color: #ccc;
  font-size: 12px;
  white-space: nowrap;
}

.vertical-lines-layer {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  margin-left: 13px;
  pointer-events: none;
  z-index: 1; /* 确保线条在圆点下方 */
}

.vertical-lines-layer line {
  filter: drop-shadow(0 0 2px rgba(0, 0, 0, 0.5));
}

.line-color-0 { 
  stroke: #ff6b6b; 
  stroke-width: 30; 
  stroke-linecap: round;
}
.line-color-1 { 
  stroke: #4ecdc4; 
  stroke-width: 30;
  stroke-linecap: round;
}
.line-color-2 { 
  stroke: #ffe66d; 
  stroke-width: 30;
  stroke-linecap: round;
}
.line-color-3 { 
  stroke: #6b5b95; 
  stroke-width: 30;
  stroke-linecap: round;
}

.segment-container {
  position: relative;
  width: 40px;
  height: 40px;
  margin-left: -10px;
  z-index: 3; 
}

.segment-circle {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background-color: #666;
  transition: all 0.3s ease;
  flex-shrink: 0;
  border: 3px solid transparent;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}

.key-value-display {
  color: white;
  font-size: 12px;
  font-weight: bold;
  text-align: center;
  z-index: 2;
}

.remove-btn {
  position: absolute;
  top: -5px;
  right: -5px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background-color: #ff4757;
  color: white;
  font-size: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  z-index: 3;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
  transition: all 0.2s;
}

.remove-btn:hover {
  transform: scale(1.2);
  background-color: #ff6b6b;
}

.line-segment.drag-over {
  transform: scale(1.1);
}



.socd-container {
  display: flex;
  height: 100%;
  padding: 20px;
  color: white;
}

.socd-content {
  flex-direction: column;
  gap: 20px;
}

.selected-keys {
  justify-content: center;
  margin: -10px 0;
}
.key-text{
  margin-bottom: 10px;
  margin-left: 40px;
  span{
    font-size: 20px;
  }
}

.key-text2{
  margin-top: 10px;
  margin-left: 40px;
  span{
    font-size: 20px;
  }
}

.key-pair {
  display: flex;
  align-items: center;
  gap: 15px;
}

.key-text-tgl{
  margin-bottom: 10px;
  margin-left: 100px;
  span{
    font-size: 20px;
  }
}

.key-display-tgl{
  margin-left: 90px;
    width: 100px;
  height: 50px;
  background-color: #444;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  cursor: pointer;
  transition: all 0.3s;
  border: 2px solid #666;
  font-size: 16px;
}

.key-display {
  width: 100px;
  height: 50px;
  background-color: #444;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  cursor: pointer;
  transition: all 0.3s;
  border: 2px solid #666;
  font-size: 16px;
}

.key-display.active {
  background-color: #555;
  border-color: #30a9f5;
  color: white;
}

.key-display:hover {
  background-color: #555;
}

.selection3{
  text-align: center;
  display: flex;
  margin-top: 20px;
  span{
    margin-top: 5px;
    width: 150px;
  }
  p{
    margin-top: 5px;
    width: 150px;
  }
}
.selection_text{
  font-size: 14px;
}

.connector {
  font-size: 20px;
  color: white;
}

.remove-key {
  position: absolute;
  top: -8px;
  right: -8px;
  width: 20px;
  height: 20px;
  background-color: #ff4757;
  color: white;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
}

.remove-key:hover {
  transform: scale(1.1);
}

/* 模式选择样式 */
.mode-selection {
  width: 300px;
  display: flex;
  align-items: center;
  text-align: left;
  gap: 10px;
  margin: 20px 0;
}

.mode-selection label {
  width: 80px;
  font-size: 20px;
}

.actions {
  margin-top: 20px;
  display: flex;
  text-align: left;
  gap: 10px;
}

.btn {
  padding: 5px 52px;
  border: none;
  border-radius: 6px;
  font-size: 18px;
  cursor: pointer;
  transition: all 0.3s;
}

.btn.apply {
  background-color: #1e81b0;
  color: white;
}

.btn.apply:hover {
  background-color: #16658a;
}

.btn.clear {
  background-color: #ff4757;
  color: white;
}

.btn.clear:hover {
  background-color: #ff6b6b;
}

.key-display.drag-over {
  background-color: #30a9f5 !important;
  border-color: #ffffff !important;
  transform: scale(1.05);
}

/* 键盘键拖拽样式 */
.key[draggable="true"] {
  cursor: grab;
}

.key[draggable="true"]:active {
  cursor: grabbing;
}
.key-display.selecting {
  animation: pulse-border 1s infinite;
  border-color: #30a9f5 !important;
}

@keyframes pulse-border {
  0% { box-shadow: 0 0 0 0 rgba(48, 169, 245, 0.7); }
  70% { box-shadow: 0 0 0 10px rgba(48, 169, 245, 0); }
  100% { box-shadow: 0 0 0 0 rgba(48, 169, 245, 0); }
}

/* 添加键盘键选中状态样式 */
.keyboard-container .key.selected-socd {
  box-shadow: 0 0 0 2px #30a9f5;
  transform: scale(1.05);
  z-index: 10;
}

.concave-k_rc-container {
  margin-top: -40px;
  margin-left: -40px;
  position: relative;
  width: 300px;
  height: 300px;
}

.concave-lines-layer {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 1;
}

.concave-lines-layer line {
  stroke-width: 30;
  stroke-linecap: round;
}

.line-color-0 { stroke: #ff6b6b; }
.line-color-1 { stroke: #4ecdc4; }
.line-color-2 { stroke: #ffe66d; }
.line-color-3 { stroke: #6b5b95; }

.concave-points-container {
  margin-top: 20px;
  position: relative;
  width: 100%;
  height: 80%;
}

.concave-point {
  
  user-select: none;
  position: absolute;
  /* width: 200px; */
  /* height: 150px; */
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s ease;
  z-index: 3;
}

.point-top-left {
  top: 0;
  left: 0;
}

.point-bottom-left {
  bottom: 0;
  left: 0;
}

.point-bottom-right {
  bottom: 0;
  right: 0;
}

.bgpage{
  position:absolute;
  top: 35%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 50%;
  height: 60%;
  border: 50px solid #cccccc;
  border-top: none;
  border-radius: 0 0 20px 20px;
 z-index:1;
}

.point-top-right {
  top: 0;
  right: 0;
}

.point-circle {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
  border: 3px solid transparent;
  position: relative;
}

.concave-point.active .point-circle {
  box-shadow: 0 0 12px currentColor;
  border: 3px solid white;
  animation: pulse 1.5s infinite;
}

.point-label {
  color: #ccc;
  font-size: 9px;
  text-align: center;
}

.your-slider-container::v-deep .el-slider__runway {
  background-color: #409EFF;
}
.your-slider-container::v-deep .el-slider__bar {
  background-color: #E4E7ED;
}
.your-slider-container::v-deep .el-slider__button {
  border-color: #E4E7ED;
}


.dks-indicator.highlighted {
  color: #27defe !important;
  font-weight: bold;
  text-shadow: 0 0 10px #27defe, 0 0 20px #27defe, 0 0 30px #00aaff, 0 0 40px #27defe;
}

.rs-settings {
  background-color: #3a3a3a;
  padding: 15px;
  border-radius: 8px;
  margin: 15px 0;
}

.rs-settings .selection3 {
  display: flex;
  margin-top: -5px;
  margin-bottom: -5px;
}

.rs-settings .selection3 span {
  min-width: 100px;
}

.key.rs-indicator {
  color: #27defe !important;
  font-weight: bold;
  text-shadow: 0 0 10px #27defe, 0 0 20px #27defe, 0 0 30px #00aaff, 0 0 40px #27defe;
}


.key.circle-key {
  border-radius: 50% !important;
  background-color: #ffaa00;
}

.key.circle-key .key-label {
  border-radius: 50%;
}

.key.circle-key .key-label {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 2px;
}

.key.circle-key .key-direction {
  font-size: 22px;
  line-height: 1;
  margin-top: -5px;
  margin-bottom: -5px;
}

.key.circle-key .key-value {
  font-size: 12px;
  font-weight: bold;
  line-height: 1.2;
  text-align: center;
  white-space: pre-wrap;
  word-break: break-word;
}

.key.circle-key .key-direction-label {
  font-size: 8px;
  opacity: 0.8;
  margin-top: 2px;
  line-height: 1;
}

.loading-axis {
  color: #ccc;
  padding: 20px;
  text-align: center;
  font-size: 14px;
}
</style>