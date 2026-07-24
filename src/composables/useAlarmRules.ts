import type { SensorData, Equipment } from '@/types'

export type SensorSeverity = 'normal' | 'caution' | 'warning'

export interface SensorThresholdConfig {
  key: keyof SensorData
  label: string
  unit: string
  min: number
  max: number
  cautionAt: number
  warningAt: number
}

const SENSOR_THRESHOLDS: Record<keyof SensorData, SensorThresholdConfig> = {
  temperature: {
    key: 'temperature',
    label: '温度',
    unit: '°C',
    min: 20,
    max: 120,
    cautionAt: 60,
    warningAt: 80,
  },
  pressure: {
    key: 'pressure',
    label: '压力',
    unit: 'MPa',
    min: 0,
    max: 2.5,
    cautionAt: 60,
    warningAt: 80,
  },
  flowRate: {
    key: 'flowRate',
    label: '流量',
    unit: 'm³/h',
    min: 0,
    max: 100,
    cautionAt: 60,
    warningAt: 80,
  },
  level: {
    key: 'level',
    label: '液位',
    unit: '%',
    min: 0,
    max: 100,
    cautionAt: 60,
    warningAt: 80,
  },
  vibration: {
    key: 'vibration',
    label: '振动',
    unit: 'mm/s',
    min: 0,
    max: 15,
    cautionAt: 60,
    warningAt: 80,
  },
}

const SEVERITY_COLORS: Record<SensorSeverity, string> = {
  normal: '#00ff88',
  caution: '#ffa500',
  warning: '#ff4444',
}

const SEVERITY_CLASSES: Record<SensorSeverity, string> = {
  normal: '',
  caution: 'caution',
  warning: 'warning',
}

export const ALARM_SENSOR_KEYS = Object.keys(SENSOR_THRESHOLDS) as (keyof SensorData)[]

export function getSensorThreshold(key: keyof SensorData): SensorThresholdConfig {
  return SENSOR_THRESHOLDS[key]
}

export function computeSensorPercentage(key: keyof SensorData, value: number): number {
  const range = SENSOR_THRESHOLDS[key]
  return Math.min(100, Math.max(0, ((value - range.min) / (range.max - range.min)) * 100))
}

export function evaluateSensorSeverity(key: keyof SensorData, value: number): SensorSeverity {
  const percentage = computeSensorPercentage(key, value)
  if (percentage > SENSOR_THRESHOLDS[key].warningAt) return 'warning'
  if (percentage > SENSOR_THRESHOLDS[key].cautionAt) return 'caution'
  return 'normal'
}

export function getSensorColor(key: keyof SensorData, value: number): string {
  const severity = evaluateSensorSeverity(key, value)
  return SEVERITY_COLORS[severity]
}

export function getSensorClass(key: keyof SensorData, value: number): string {
  const severity = evaluateSensorSeverity(key, value)
  return SEVERITY_CLASSES[severity]
}

export function evaluateEquipmentAlarm(equipment: Equipment): boolean {
  if (equipment.status === 'fault') return true
  for (const key of ALARM_SENSOR_KEYS) {
    if (evaluateSensorSeverity(key, equipment.sensorData[key]) === 'warning') {
      return true
    }
  }
  return false
}

export function getEquipmentAlarmLevel(equipment: Equipment): SensorSeverity {
  if (equipment.status === 'fault') return 'warning'
  let worst: SensorSeverity = 'normal'
  for (const key of ALARM_SENSOR_KEYS) {
    const severity = evaluateSensorSeverity(key, equipment.sensorData[key])
    if (severity === 'warning') return 'warning'
    if (severity === 'caution') worst = 'caution'
  }
  return worst
}
