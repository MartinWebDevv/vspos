// Shared week label utility — used by OrdererPanel, LowStock, and ReceiveShipment
// Must be identical everywhere to ensure order reports are found correctly
export function getWeekLabel(date = new Date()) {
  const monday = new Date(date)
  monday.setDate(date.getDate() - date.getDay() + 1)
  // Use explicit numeric formatting to avoid any locale variation
  const month = monday.toLocaleString('en-US', { month: 'short' })
  const day = monday.getDate()
  const year = monday.getFullYear()
  return `Week of ${month} ${day}, ${year}`
}


// These are AVERAGE combined rates — actual rate depends on your city/county.
// Always verify and override with your exact local rate in store settings.
export const US_STATES = [
  { name: 'Alabama', abbr: 'AL', rate: 9.29 },
  { name: 'Alaska', abbr: 'AK', rate: 1.82 },
  { name: 'Arizona', abbr: 'AZ', rate: 8.37 },
  { name: 'Arkansas', abbr: 'AR', rate: 9.46 },
  { name: 'California', abbr: 'CA', rate: 8.85 },
  { name: 'Colorado', abbr: 'CO', rate: 7.81 },
  { name: 'Connecticut', abbr: 'CT', rate: 6.35 },
  { name: 'Delaware', abbr: 'DE', rate: 0.0 },
  { name: 'Florida', abbr: 'FL', rate: 7.02 },
  { name: 'Georgia', abbr: 'GA', rate: 7.39 },
  { name: 'Hawaii', abbr: 'HI', rate: 4.50 },
  { name: 'Idaho', abbr: 'ID', rate: 6.03 },
  { name: 'Illinois', abbr: 'IL', rate: 8.85 },
  { name: 'Indiana', abbr: 'IN', rate: 7.00 },
  { name: 'Iowa', abbr: 'IA', rate: 6.94 },
  { name: 'Kansas', abbr: 'KS', rate: 8.71 },
  { name: 'Kentucky', abbr: 'KY', rate: 6.00 },
  { name: 'Louisiana', abbr: 'LA', rate: 10.11 },
  { name: 'Maine', abbr: 'ME', rate: 5.50 },
  { name: 'Maryland', abbr: 'MD', rate: 6.00 },
  { name: 'Massachusetts', abbr: 'MA', rate: 6.25 },
  { name: 'Michigan', abbr: 'MI', rate: 6.00 },
  { name: 'Minnesota', abbr: 'MN', rate: 7.49 },
  { name: 'Mississippi', abbr: 'MS', rate: 7.07 },
  { name: 'Missouri', abbr: 'MO', rate: 8.33 },
  { name: 'Montana', abbr: 'MT', rate: 0.0 },
  { name: 'Nebraska', abbr: 'NE', rate: 6.94 },
  { name: 'Nevada', abbr: 'NV', rate: 8.375 },
  { name: 'New Hampshire', abbr: 'NH', rate: 0.0 },
  { name: 'New Jersey', abbr: 'NJ', rate: 6.60 },
  { name: 'New Mexico', abbr: 'NM', rate: 7.68 },
  { name: 'New York', abbr: 'NY', rate: 8.53 },
  { name: 'North Carolina', abbr: 'NC', rate: 6.99 },
  { name: 'North Dakota', abbr: 'ND', rate: 6.89 },
  { name: 'Ohio', abbr: 'OH', rate: 7.24 },
  { name: 'Oklahoma', abbr: 'OK', rate: 8.99 },
  { name: 'Oregon', abbr: 'OR', rate: 0.0 },
  { name: 'Pennsylvania', abbr: 'PA', rate: 6.34 },
  { name: 'Rhode Island', abbr: 'RI', rate: 7.00 },
  { name: 'South Carolina', abbr: 'SC', rate: 7.50 },
  { name: 'South Dakota', abbr: 'SD', rate: 6.11 },
  { name: 'Tennessee', abbr: 'TN', rate: 9.61 },
  { name: 'Texas', abbr: 'TX', rate: 8.19 },
  { name: 'Utah', abbr: 'UT', rate: 7.19 },
  { name: 'Vermont', abbr: 'VT', rate: 6.36 },
  { name: 'Virginia', abbr: 'VA', rate: 5.73 },
  { name: 'Washington', abbr: 'WA', rate: 9.51 },
  { name: 'West Virginia', abbr: 'WV', rate: 6.52 },
  { name: 'Wisconsin', abbr: 'WI', rate: 5.70 },
  { name: 'Wyoming', abbr: 'WY', rate: 5.44 },
]