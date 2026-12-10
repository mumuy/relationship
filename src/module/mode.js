/*
 * 模式数据
*/
import _input from './data/input.js';
import _sort from './data/sort.js';
import $map from './map.js';
import { objectToMap, mergeMap } from './utils.js';

let modeHash = {};             // 模式增量数据缓存
let snapshots = {};            // 模式快照缓存: sign -> {mode, reverse}
let $mode = new Map($map);     // 模式数据: id -> name
let $reverse = new Map();      // 模式反向数据: name -> id
let currentSign = 'default';   // 当前模式标识，避免重复重建

// 反向数据处理（合并到临时副本，不污染 $mode）
const buildReverse = function ($modeData) {
    let $key = mergeMap(new Map($modeData), objectToMap(_input));
    $key = mergeMap($key, objectToMap(_sort));
    const $reverseData = new Map();
    $key.forEach((names, key) => {
        names.forEach((name) => {
            const list = $reverseData.get(name) || [];
            list.push(key);
            $reverseData.set(name, list);
        });
    });
    return $reverseData;
}

// 生成模式数据快照
const buildSnapshot = function (sign) {
    const mode = new Map($map);
    const delta = modeHash[sign];
    if (delta) {
        delta.forEach((modeValue, key) => {
            const originalValue = $map.get(key) || [];
            mode.set(key, [...modeValue, ...originalValue]);
        });
    }
    return { mode, reverse: buildReverse(mode) };
};

snapshots['default'] = buildSnapshot('default');
$mode = snapshots['default'].mode;
$reverse = snapshots['default'].reverse;

// 设置模式数据
export function setModeData(sign, data) {
    const modeMap = modeHash[sign] || new Map();
    modeHash[sign] = mergeMap(modeMap,objectToMap(data));
    delete snapshots[sign];  // 增量数据已变更，快照失效
    if (sign === currentSign) {
        currentSign = null;  // 当前模式正在使用，强制下次调用重建
    }
};

// 获取模式数据
export function switchMode(sign) {
    sign = sign || 'default';
    if (sign === currentSign) {
        return;
    }
    if (!snapshots[sign]) {
        snapshots[sign] = buildSnapshot(sign);
    }
    ({ mode: $mode, reverse: $reverse } = snapshots[sign]);
    currentSign = sign;
};

export { $mode, $reverse };
