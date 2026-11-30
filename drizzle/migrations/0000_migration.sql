CREATE TABLE public.complaints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL,
  category text NOT NULL,
  department text NOT NULL,
  location text NOT NULL,
  complaint_date date NOT NULL DEFAULT current_date,
  status text NOT NULL DEFAULT 'Pending',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.complaints TO anon, authenticated;
GRANT ALL ON public.complaints TO service_role;
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read complaints" ON public.complaints FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Anyone can submit complaints" ON public.complaints FOR INSERT TO anon, authenticated
  WITH CHECK (status = 'Pending' AND length(title) BETWEEN 3 AND 200 AND length(description) BETWEEN 10 AND 2000);

INSERT INTO public.complaints (title, description, category, department, location, complaint_date, status) VALUES
('Streetlight not working on MG Road','The streetlight near bus stop 14 has been off for two weeks, making the road unsafe at night.','Electricity','Public Works','Sector 12','2026-10-02','Resolved'),
('Streetlights out again near bus stop','Streetlights near bus stop 14 stopped working again after repair last month. Area is dark at night.','Electricity','Public Works','Sector 12','2026-11-05','Pending'),
('Dark street, lights flickering','Multiple streetlights flicker and go off on the main road of Sector 12 every evening.','Electricity','Public Works','Sector 12','2026-11-18','In Progress'),
('Frequent power cuts in evening','Power goes off daily between 7 and 9 PM for the last 10 days. Transformer seems overloaded.','Electricity','Power Distribution','Green Park','2026-10-11','Resolved'),
('Power outage every night','Daily power outage again in the evening, the transformer near the park makes noise and trips.','Electricity','Power Distribution','Green Park','2026-11-09','Pending'),
('Transformer overload causing outages','Repeated power cuts due to overloaded transformer. Residents have complained multiple times.','Electricity','Power Distribution','Green Park','2026-11-22','Pending'),
('Garbage not collected for a week','Garbage collection truck has not come to our lane for 7 days. Waste is piling up and smells.','Sanitation','Municipal Sanitation','Old Town','2026-10-05','Resolved'),
('Garbage pile near market','Overflowing garbage bins near the vegetable market, not collected regularly. Stray animals spread waste.','Sanitation','Municipal Sanitation','Old Town','2026-10-28','In Progress'),
('Waste collection missed again','Garbage truck skipped our street again this week. Bins overflowing near the market.','Sanitation','Municipal Sanitation','Old Town','2026-11-20','Pending'),
('Water supply contaminated','Tap water is muddy and smells bad in the morning supply. Several families fell sick.','Water Supply','Water Board','Riverside','2026-09-30','Resolved'),
('Dirty water from taps','Muddy, smelly water coming from taps again. Pipeline leakage suspected near the main road.','Water Supply','Water Board','Riverside','2026-11-03','In Progress'),
('Pipeline leakage on main road','Water pipeline is leaking near the junction, wasting water and causing contaminated supply.','Water Supply','Water Board','Riverside','2026-11-24','Pending'),
('Low water pressure','Water pressure is very low on upper floors for the past month.','Water Supply','Water Board','Sector 12','2026-11-12','Pending'),
('Large pothole near school','A deep pothole outside the primary school gate is causing accidents for two-wheelers.','Roads','Public Works','Lakeview','2026-10-08','Resolved'),
('Potholes reappeared after repair','The pothole near the school was patched but reappeared after the rain. Road is dangerous.','Roads','Public Works','Lakeview','2026-11-10','Pending'),
('Road damaged after rain','Road surface broken with many potholes near school junction after heavy rain.','Roads','Public Works','Lakeview','2026-11-25','Pending'),
('Delay in pension disbursement','My pension has not been credited for two months despite submitting all documents.','Administration','Social Welfare','Central District','2026-10-15','Resolved'),
('Pension payment delayed again','Pension credited late again this month. Staff say the verification process is pending.','Administration','Social Welfare','Central District','2026-11-16','Pending'),
('Rude behaviour at help desk','Staff at the citizen help desk were rude and refused to accept my application.','Administration','Citizen Services','Central District','2026-11-01','Resolved'),
('Hospital long waiting time','Waited 5 hours at the government hospital OPD; only one doctor available.','Healthcare','Health Department','Green Park','2026-10-20','In Progress'),
('Shortage of doctors in OPD','OPD at the district hospital had very long waiting time again due to shortage of doctors.','Healthcare','Health Department','Green Park','2026-11-21','Pending'),
('Sewage overflow in lane','Sewage drain is blocked and overflowing into the street, causing foul smell.','Sanitation','Municipal Sanitation','Riverside','2026-11-14','Pending'),
('Blocked drain overflowing','Drain blocked again and sewage overflowing on the road after rain.','Sanitation','Municipal Sanitation','Riverside','2026-11-26','Pending'),
('Bus service irregular','Route 21 buses do not follow schedule; commuters wait over an hour.','Transport','Transport Department','Lakeview','2026-11-07','Resolved');