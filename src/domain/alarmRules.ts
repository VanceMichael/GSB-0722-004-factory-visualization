import type { Equipment, SensorData } from '@/types'

/**
 * 报警规则领域模块。
 *
 * 这里是「什么算异常、异常有多严重、异常显示成什么颜色」的唯一归属。
 * 页面组件只调用这里导出的函数拿结果，不再各自计算阈值，
 * 后续新增传感器规则也只改这一个文件。
 */

export type SensorMetricKey = keyof SensorData

/** 单个传感器指标从正常到异常的严重程度。 */
export type AlarmSeverity = 'normal' | 'caution' | 'warning'

/** 每个传感器指标的量程定义，用于把原始读数归一化成百分比。 */
export interface SensorMetricRule {
  readonly key: SensorMetricKey
  readonly range: { readonly min: number; readonly max: number }
}

/** 归一化百分比超过该值判为「注意」。 */
const CAUTION_PERCENTAGE = 60
/** 归一化百分比超过该值判为「警告」。 */
const WARNING_PERCENTAGE = 80

/**
 * 各传感器指标量程。数值沿用页面原有阈值，保证展示效果不变。
 */
export const SENSOR_METRIC_RULES: Record<SensorMetricKey, SensorMetricRule> = {
  temperature: { key: 'temperature', range: { min: 20, max: 120 } },
  pressure: { key: 'pressure', range: { min: 0, max: 2.5 } },
  flowRate: { key: 'flowRate', range: { min: 0, max: 100 } },
  level: { key: 'level', range: { min: 0, max: 100 } },
  vibration: { key: 'vibration', range: { min: 0, max: 15 } }
}

/** 严重程度到展示颜色的映射，与原组件内联色值保持一致。 */
export const SEVERITY_COLORS: Record<AlarmSeverity, string> = {
  normal: '#00ff88',
  caution: '#ffa500',
  warning: '#ff4444'
}

/** 把某个传感器读数归一化到 0-100 的量程百分比。 */
export function getSensorPercentage(key: SensorMetricKey, value: number): number {
  const { range } = SENSOR_METRIC_RULES[key]
  const ratio = (value - range.min) / (range.max - range.min)
  return Math.min(100, Math.max(0, ratio * 100))
}

/** 依据归一化百分比给出某个传感器读数的严重程度。 */
export function getSensorSeverity(key: SensorMetricKey, value: number): AlarmSeverity {
  const percentage = getSensorPercentage(key, value)
  if (percentage > WARNING_PERCENTAGE) {
    return 'warning'
  }
  if (percentage > CAUTION_PERCENTAGE) {
    return 'caution'
  }
  return 'normal'
}

/** 传感器读数对应的展示颜色。 */
export function getSensorColor(key: SensorMetricKey, value: number): string {
  return SEVERITY_COLORS[getSensorSeverity(key, value)]
}

/**
 * 传感器读数对应的 CSS 类名。
 * 正常时返回空串（不加类），与原组件的 getSensorClass 行为一致。
 */
export function getSensorClass(key: SensorMetricKey, value: number): '' | 'caution' | 'warning' {
  const severity = getSensorSeverity(key, value)
  return severity === 'normal' ? '' : severity
}

/**
 * 设备是否处于报警状态 —— 报警列表、状态灯等都以此为准。
 *
 * 当前规则沿用设备数据自带的 isAlarming 标记，保证报警设备集合不变。
 * 后续要加「按传感器阈值自动报警」时，只需在这里合并
 * getSensorSeverity 的结果即可，页面组件无需改动。
 */
export function isEquipmentAlarming(equipment: Equipment): boolean {
  return equipment.isAlarming
}
