import type {
  AlarmEvaluation,
  Equipment,
  SensorData,
  SensorKey,
  SensorRange,
  SensorSeverity,
  SensorState
} from '@/types'

export const SENSOR_RANGES: Record<SensorKey, SensorRange> = {
  temperature: { min: 20, max: 120, unit: '°C' },
  pressure: { min: 0, max: 2.5, unit: 'MPa' },
  flowRate: { min: 0, max: 100, unit: 'm³/h' },
  level: { min: 0, max: 100, unit: '%' },
  vibration: { min: 0, max: 15, unit: 'mm/s' }
}

export const SENSOR_LABELS: Record<SensorKey, string> = {
  temperature: '温度',
  pressure: '压力',
  flowRate: '流量',
  level: '液位',
  vibration: '振动'
}

const CAUTION_PERCENT = 60
const WARNING_PERCENT = 80

const SEVERITY_COLORS: Record<SensorSeverity, string> = {
  normal: '#00ff88',
  caution: '#ffa500',
  warning: '#ff4444'
}

export const getSensorPercentage = (
  sensorData: SensorData,
  key: SensorKey
): number => {
  const range = SENSOR_RANGES[key]
  const value = sensorData[key]
  const span = range.max - range.min
  if (span === 0) return 0
  return Math.min(100, Math.max(0, ((value - range.min) / span) * 100))
}

export const getSensorSeverity = (
  sensorData: SensorData,
  key: SensorKey
): SensorSeverity => {
  const percentage = getSensorPercentage(sensorData, key)
  if (percentage > WARNING_PERCENT) return 'warning'
  if (percentage > CAUTION_PERCENT) return 'caution'
  return 'normal'
}

export const getSensorColor = (
  sensorData: SensorData,
  key: SensorKey
): string => SEVERITY_COLORS[getSensorSeverity(sensorData, key)]

export const getSensorState = (
  sensorData: SensorData,
  key: SensorKey
): SensorState => ({
  key,
  label: SENSOR_LABELS[key],
  value: sensorData[key],
  unit: SENSOR_RANGES[key].unit,
  percentage: getSensorPercentage(sensorData, key),
  severity: getSensorSeverity(sensorData, key),
  color: getSensorColor(sensorData, key)
})

export const getAllSensorStates = (sensorData: SensorData): SensorState[] =>
  (Object.keys(SENSOR_RANGES) as SensorKey[]).map(key =>
    getSensorState(sensorData, key)
  )

export const evaluateAlarm = (equipment: Equipment): AlarmEvaluation => {
  const sensorStates = getAllSensorStates(equipment.sensorData)
  const reasons: string[] = []

  if (equipment.status === 'fault') {
    reasons.push('设备处于故障状态')
  }

  for (const state of sensorStates) {
    if (state.severity === 'warning') {
      reasons.push(`${state.label} ${state.value.toFixed(1)}${state.unit} 超过警戒值`)
    }
  }

  const isAlarming = equipment.status === 'fault'

  return { isAlarming, reasons, sensorStates }
}

export const getAlarmEquipment = <T extends Equipment>(
  equipmentList: readonly T[]
): T[] => equipmentList.filter(eq => eq.isAlarming)
