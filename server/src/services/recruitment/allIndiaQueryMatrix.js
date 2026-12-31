/**
 * Complete discovery query matrix covering all 28 Indian States and 8 Union Territories.
 * Rotates automatically, prioritizing states/UTs with zero or low job coverage.
 */
export const ALL_INDIA_STATE_QUERIES = [
  // States (28)
  { state: 'Andhra Pradesh', city: 'Visakhapatnam OR Vijayawada', type: 'state' },
  { state: 'Arunachal Pradesh', city: 'Itanagar OR remote', type: 'state' },
  { state: 'Assam', city: 'Guwahati', type: 'state' },
  { state: 'Bihar', city: 'Patna', type: 'state' },
  { state: 'Chhattisgarh', city: 'Raipur OR Bhilai', type: 'state' },
  { state: 'Goa', city: 'Panaji OR Goa', type: 'state' },
  { state: 'Gujarat', city: 'Ahmedabad OR Surat OR Vadodara', type: 'state' },
  { state: 'Haryana', city: 'Gurugram OR Faridabad', type: 'state' },
  { state: 'Himachal Pradesh', city: 'Shimla OR Dharamshala', type: 'state' },
  { state: 'Jharkhand', city: 'Ranchi OR Jamshedpur', type: 'state' },
  { state: 'Karnataka', city: 'Bengaluru OR Mysuru OR Mangaluru', type: 'state' },
  { state: 'Kerala', city: 'Kochi OR Thiruvananthapuram', type: 'state' },
  { state: 'Madhya Pradesh', city: 'Indore OR Bhopal', type: 'state' },
  { state: 'Maharashtra', city: 'Mumbai OR Pune OR Nagpur OR Nashik', type: 'state' },
  { state: 'Manipur', city: 'Imphal OR remote', type: 'state' },
  { state: 'Meghalaya', city: 'Shillong OR remote', type: 'state' },
  { state: 'Mizoram', city: 'Aizawl OR remote', type: 'state' },
  { state: 'Nagaland', city: 'Kohima OR Dimapur', type: 'state' },
  { state: 'Odisha', city: 'Bhubaneswar OR Cuttack', type: 'state' },
  { state: 'Punjab', city: 'Mohali OR Chandigarh OR Ludhiana', type: 'state' },
  { state: 'Rajasthan', city: 'Jaipur OR Jodhpur OR Udaipur', type: 'state' },
  { state: 'Sikkim', city: 'Gangtok OR remote', type: 'state' },
  { state: 'Tamil Nadu', city: 'Chennai OR Coimbatore OR Madurai', type: 'state' },
  { state: 'Telangana', city: 'Hyderabad OR Warangal', type: 'state' },
  { state: 'Tripura', city: 'Agartala OR remote', type: 'state' },
  { state: 'Uttar Pradesh', city: 'Noida OR Lucknow OR Kanpur', type: 'state' },
  { state: 'Uttarakhand', city: 'Dehradun OR Roorkee', type: 'state' },
  { state: 'West Bengal', city: 'Kolkata OR Siliguri', type: 'state' },
  // Union Territories (8)
  { state: 'Andaman & Nicobar Islands', city: 'Port Blair OR remote', type: 'ut' },
  { state: 'Chandigarh', city: 'Chandigarh', type: 'ut' },
  { state: 'Dadra & Nagar Haveli and Daman & Diu', city: 'Silvassa OR Daman', type: 'ut' },
  { state: 'Delhi (NCT)', city: 'New Delhi OR Delhi NCR', type: 'ut' },
  { state: 'Jammu & Kashmir', city: 'Jammu OR Srinagar', type: 'ut' },
  { state: 'Ladakh', city: 'Leh OR remote', type: 'ut' },
  { state: 'Lakshadweep', city: 'Kavaratti OR remote', type: 'ut' },
  { state: 'Puducherry', city: 'Puducherry', type: 'ut' },
];

/**
 * Select the next batch of Indian States/UTs prioritizing zero/low-coverage regions.
 */
export const getNextAllIndiaStateBatch = (stateCounts = {}, batchSize = 4, offset = 0) => {
  const ranked = ALL_INDIA_STATE_QUERIES.map((entry, idx) => ({
    ...entry,
    idx,
    count: Number(stateCounts?.[entry.state] || 0),
  })).sort((a, b) => a.count - b.count || ((a.idx - offset + ALL_INDIA_STATE_QUERIES.length) % ALL_INDIA_STATE_QUERIES.length) - ((b.idx - offset + ALL_INDIA_STATE_QUERIES.length) % ALL_INDIA_STATE_QUERIES.length));

  return ranked.slice(0, Math.min(batchSize, ranked.length));
};
