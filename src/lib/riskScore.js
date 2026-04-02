/**
 * MedPortal Risk Prediction Engine v2
 * 
 * A weighted, multi-factor cardiovascular risk model inspired by
 * Framingham Heart Study risk scoring and WHO CVD risk charts.
 * 
 * Each factor contributes a weighted sub-score (0-100), and the
 * final score is a weighted average of all factors.
 */

// ─── Individual Factor Scorers ───────────────────────────────────────────────

function scoreAge(age) {
  if (age < 30) return { score: 5,  status: 'optimal',  note: 'Low age-related risk' }
  if (age < 40) return { score: 15, status: 'normal',   note: 'Moderate age factor' }
  if (age < 50) return { score: 35, status: 'elevated', note: 'Age increases baseline risk' }
  if (age < 60) return { score: 55, status: 'high',     note: 'Significant age-related risk' }
  if (age < 70) return { score: 75, status: 'high',     note: 'High age-related cardiovascular risk' }
  return              { score: 90, status: 'critical',  note: 'Very high age-related risk' }
}

function scoreBloodPressure(systolic, diastolic) {
  // Using JNC 8 / ACC/AHA 2017 guidelines
  if (systolic < 120 && diastolic < 80)
    return { score: 5,  status: 'optimal',  note: 'Normal blood pressure' }
  if (systolic < 130 && diastolic < 80)
    return { score: 20, status: 'normal',   note: 'Elevated — monitor regularly' }
  if (systolic < 140 || diastolic < 90)
    return { score: 45, status: 'elevated', note: 'Stage 1 hypertension' }
  if (systolic < 160 || diastolic < 100)
    return { score: 68, status: 'high',     note: 'Stage 2 hypertension — treatment recommended' }
  if (systolic < 180)
    return { score: 82, status: 'high',     note: 'Severe hypertension — consult doctor urgently' }
  return               { score: 95, status: 'critical', note: 'Hypertensive crisis — immediate attention' }
}

function scoreHeartRate(hr) {
  if (hr < 40)
    return { score: 80, status: 'critical',  note: 'Bradycardia — dangerously low' }
  if (hr < 50)
    return { score: 55, status: 'high',      note: 'Low heart rate — possible bradycardia' }
  if (hr <= 70)
    return { score: 5,  status: 'optimal',   note: 'Excellent resting heart rate' }
  if (hr <= 85)
    return { score: 15, status: 'normal',    note: 'Normal heart rate' }
  if (hr <= 100)
    return { score: 35, status: 'elevated',  note: 'Slightly elevated — monitor' }
  if (hr <= 120)
    return { score: 60, status: 'high',      note: 'Tachycardia — consult doctor' }
  return               { score: 85, status: 'critical', note: 'Severe tachycardia — urgent attention' }
}

function scoreBloodSugar(bs) {
  // Fasting glucose guidelines (mg/dL)
  if (bs < 70)
    return { score: 65, status: 'high',      note: 'Hypoglycemia — dangerously low' }
  if (bs <= 99)
    return { score: 5,  status: 'optimal',   note: 'Normal fasting glucose' }
  if (bs <= 125)
    return { score: 40, status: 'elevated',  note: 'Pre-diabetic range — lifestyle changes needed' }
  if (bs <= 200)
    return { score: 70, status: 'high',      note: 'Diabetic range — medical attention needed' }
  return               { score: 90, status: 'critical', note: 'Severely elevated — urgent care required' }
}

function scoreBMI(bmi) {
  if (bmi < 16)
    return { score: 75, status: 'critical',  note: 'Severely underweight' }
  if (bmi < 18.5)
    return { score: 40, status: 'elevated',  note: 'Underweight — nutritional risk' }
  if (bmi <= 24.9)
    return { score: 5,  status: 'optimal',   note: 'Healthy weight' }
  if (bmi <= 29.9)
    return { score: 30, status: 'elevated',  note: 'Overweight — increased metabolic risk' }
  if (bmi <= 34.9)
    return { score: 58, status: 'high',      note: 'Obese (Class I) — significant risk' }
  if (bmi <= 39.9)
    return { score: 75, status: 'high',      note: 'Obese (Class II) — high cardiovascular risk' }
  return               { score: 90, status: 'critical', note: 'Obese (Class III) — very high risk' }
}

function scoreCholesterol(chol) {
  // Total cholesterol (mg/dL)
  if (chol < 150)
    return { score: 10, status: 'optimal',   note: 'Very low cholesterol' }
  if (chol <= 199)
    return { score: 5,  status: 'optimal',   note: 'Desirable cholesterol level' }
  if (chol <= 239)
    return { score: 35, status: 'elevated',  note: 'Borderline high — dietary changes recommended' }
  if (chol <= 279)
    return { score: 62, status: 'high',      note: 'High cholesterol — medical review needed' }
  return               { score: 85, status: 'critical', note: 'Very high — significant atherosclerosis risk' }
}

function scoreLifestyleFactors(smoking, diabetes, family_history) {
  let score = 0
  const flags = []

  if (smoking) {
    score += 35
    flags.push({ label: 'Smoker', impact: '+35pts', color: 'orange' })
  }
  if (diabetes) {
    score += 30
    flags.push({ label: 'Diabetic', impact: '+30pts', color: 'red' })
  }
  if (family_history) {
    score += 20
    flags.push({ label: 'Family History', impact: '+20pts', color: 'purple' })
  }

  const capped = Math.min(100, score)
  const status = capped === 0 ? 'optimal' : capped < 35 ? 'elevated' : capped < 70 ? 'high' : 'critical'
  const note = flags.length === 0
    ? 'No additional risk factors'
    : flags.map(f => f.label).join(', ') + ' detected'

  return { score: capped, status, note, flags }
}

// ─── Status Config ────────────────────────────────────────────────────────────
export const STATUS_CONFIG = {
  optimal:  { color: '#10b981', bg: '#d1fae5', label: 'Optimal',  textColor: '#065f46' },
  normal:   { color: '#3b82f6', bg: '#dbeafe', label: 'Normal',   textColor: '#1e40af' },
  elevated: { color: '#f59e0b', bg: '#fef3c7', label: 'Elevated', textColor: '#92400e' },
  high:     { color: '#ef4444', bg: '#fee2e2', label: 'High',     textColor: '#991b1b' },
  critical: { color: '#7c3aed', bg: '#ede9fe', label: 'Critical', textColor: '#4c1d95' },
}

// ─── Main Prediction Function ─────────────────────────────────────────────────
export function calculateRisk(data) {
  const factors = [
    {
      key: 'age',
      label: 'Age',
      weight: 0.15,
      icon: '🎂',
      ...scoreAge(Number(data.age)),
      value: `${data.age} yrs`,
    },
    {
      key: 'blood_pressure',
      label: 'Blood Pressure',
      weight: 0.22,
      icon: '🩺',
      ...scoreBloodPressure(Number(data.blood_pressure_systolic), Number(data.blood_pressure_diastolic)),
      value: `${data.blood_pressure_systolic}/${data.blood_pressure_diastolic} mmHg`,
    },
    {
      key: 'heart_rate',
      label: 'Heart Rate',
      weight: 0.10,
      icon: '❤️',
      ...scoreHeartRate(Number(data.heart_rate)),
      value: `${data.heart_rate} bpm`,
    },
    {
      key: 'blood_sugar',
      label: 'Blood Sugar',
      weight: 0.18,
      icon: '🩸',
      ...scoreBloodSugar(Number(data.blood_sugar)),
      value: `${data.blood_sugar} mg/dL`,
    },
    {
      key: 'bmi',
      label: 'BMI',
      weight: 0.15,
      icon: '⚖️',
      ...scoreBMI(Number(data.bmi)),
      value: `${data.bmi} kg/m²`,
    },
    {
      key: 'cholesterol',
      label: 'Cholesterol',
      weight: 0.12,
      icon: '🧪',
      ...scoreCholesterol(Number(data.cholesterol)),
      value: `${data.cholesterol} mg/dL`,
    },
    {
      key: 'lifestyle',
      label: 'Lifestyle Factors',
      weight: 0.08,
      icon: '🚬',
      ...scoreLifestyleFactors(data.smoking, data.diabetes, data.family_history),
      value: [data.smoking && 'Smoking', data.diabetes && 'Diabetes', data.family_history && 'Family Hx'].filter(Boolean).join(', ') || 'None',
    },
  ]

  // Weighted average
  const raw = factors.reduce((sum, f) => sum + f.score * f.weight, 0)
  const risk_score = Math.round(Math.min(100, raw))
  const risk_label = risk_score >= 65 ? 'High' : risk_score >= 35 ? 'Medium' : 'Low'

  // Overall risk category
  const criticalCount = factors.filter(f => f.status === 'critical').length
  const highCount     = factors.filter(f => f.status === 'high').length

  // Key insights
  const insights = []
  factors.forEach(f => {
    if (f.status === 'critical') insights.push({ type: 'critical', text: `⚠️ ${f.label}: ${f.note}` })
    else if (f.status === 'high') insights.push({ type: 'high', text: `🔴 ${f.label}: ${f.note}` })
  })
  const positives = factors.filter(f => f.status === 'optimal').map(f => `✅ ${f.label} is optimal`)

  return {
    risk_score,
    risk_label,
    factors,
    insights,
    positives,
    criticalCount,
    highCount,
  }
}

export function getRiskColor(score) {
  if (score >= 65) return '#ef4444'
  if (score >= 35) return '#f59e0b'
  return '#10b981'
}
