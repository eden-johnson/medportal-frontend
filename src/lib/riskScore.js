// Rule-based risk scoring (replaces ML model)
export function calculateRisk(data) {
  let score = 0

  // Age
  if (data.age > 60) score += 20
  else if (data.age > 45) score += 12
  else if (data.age > 30) score += 5

  // Blood Pressure
  if (data.blood_pressure_systolic > 160) score += 20
  else if (data.blood_pressure_systolic > 140) score += 12
  else if (data.blood_pressure_systolic > 120) score += 5

  // Heart Rate
  if (data.heart_rate > 100 || data.heart_rate < 50) score += 8
  else if (data.heart_rate > 90) score += 4

  // Blood Sugar
  if (data.blood_sugar > 200) score += 20
  else if (data.blood_sugar > 140) score += 12
  else if (data.blood_sugar > 100) score += 5

  // BMI
  if (data.bmi > 35) score += 15
  else if (data.bmi > 30) score += 10
  else if (data.bmi > 25) score += 5

  // Cholesterol
  if (data.cholesterol > 280) score += 12
  else if (data.cholesterol > 240) score += 7
  else if (data.cholesterol > 200) score += 3

  // Risk factors
  if (data.smoking) score += 15
  if (data.diabetes) score += 15
  if (data.family_history) score += 10

  const risk_score = Math.min(100, score)
  const risk_label = risk_score >= 60 ? 'High' : risk_score >= 30 ? 'Medium' : 'Low'

  return { risk_score, risk_label }
}
