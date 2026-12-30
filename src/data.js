/* Meridian Industrial — synthetic enterprise data.
   All entities, financials, facilities, suppliers, events and initiatives are fictional.
   Figures are USD billions unless marked. */
(function () {
  const D = {};

  D.meta = {
    company: 'Meridian Industrial',
    ticker: 'NYSE: MDR',
    tagline: 'Advanced manufacturing, engineered for what comes next.',
    asOf: '30 December 2026',
    fiscal: 'FY2026 actuals · FY2027–2031 plan horizon',
    sharesM: 620,
    netDebt0: 9.0,
    cash0: 1.4,
    undrawn0: 4.0,
    investedCapital0: 32.5,
    wacc: 0.082,
    exitMultiple: 14.0,
    taxRate: 0.22,
    terminalGrowth: 0.025,
    baseCapex: 4.0,
    baseDA: 2.0,
    baseRevenue: 48.0,
    baseEBITDA: 7.2,
    baseFCF: 1.556,
    maintenanceCapex: 2.7,
    nwcPct: 0.15,
    importedCOGS: 13.5,
    commodityCOGS: 8.2,
    expectedLoss0: 0.32,
    reserveRiskTolerance: 55
  };

  D.divisions = [
    { id: 'aero',     name: 'Aerospace & Defense',      short: 'Aero & Defense',    rev: 11.2, ebitda: 1.70, margin: 0.1518, growth: 0.032, color: '#7fddc2', facilities: 7, description: 'Commercial aerostructures, propulsion and defense electronics.' },
    { id: 'auto',     name: 'Industrial Automation',    short: 'Automation',        rev: 9.6,  ebitda: 1.68, margin: 0.1750, growth: 0.041, color: '#7fb2ff', facilities: 8, description: 'Robotics, motion control, sensors and factory software.' },
    { id: 'energy',   name: 'Energy Transition Systems',short: 'Energy Systems',    rev: 7.4,  ebitda: 0.89, margin: 0.1203, growth: 0.058, color: '#e8bb72', facilities: 7, description: 'Grid equipment, power conversion, storage and hydrogen systems.' },
    { id: 'mobility', name: 'Precision Mobility',       short: 'Mobility',          rev: 7.8,  ebitda: 1.02, margin: 0.1308, growth: 0.021, color: '#b9a3ff', facilities: 7, description: 'Powertrain, chassis, battery modules and mobility components.' },
    { id: 'semi',     name: 'Semiconductor Equipment',  short: 'Semiconductor',     rev: 6.6,  ebitda: 1.32, margin: 0.2000, growth: 0.052, color: '#ff917e', facilities: 6, description: 'Wafer-fab equipment, metrology, optics and advanced packaging.' },
    { id: 'medical',  name: 'Medical & Life Sciences',  short: 'Medical',           rev: 5.4,  ebitda: 0.59, margin: 0.1093, growth: 0.036, color: '#a7d86d', facilities: 7, description: 'Surgical robotics, diagnostics hardware, implants and sterile assemblies.' }
  ];

  D.countries = [
    'United States','France','Japan','India','United Kingdom','Germany','China','Czechia','Mexico','Brazil',
    'Netherlands','Poland','Spain','South Korea','Thailand','Taiwan','Singapore','Malaysia','Costa Rica',
    'Canada','Italy','Sweden','Switzerland','Austria','Ireland','Belgium','Denmark','Finland','Norway',
    'United Arab Emirates','Saudi Arabia','South Africa','Turkey','Vietnam','Indonesia','Australia','New Zealand','Chile'
  ];

  /* w = revenue weight inside division; wfRaw is scaled to 120,000 employees at load. */
  D.facilities = [
    { id:'F01', name:'Auburn Aerospace Campus', city:'Auburn, WA', country:'United States', cc:'US', lat:47.3, lon:-122.2, div:'aero', type:'Final assembly', w:3.2, util:0.88, wfRaw:11500, risk:42, single:2, lead:12, note:'Primary commercial aerostructures and wing systems campus.' },
    { id:'F02', name:'Toulouse Aerostructures', city:'Toulouse', country:'France', cc:'FR', lat:43.6, lon:1.44, div:'aero', type:'Aerostructures', w:2.4, util:0.84, wfRaw:8200, risk:48, single:2, lead:14, note:'European fuselage and composite structures hub.' },
    { id:'F03', name:'Nagoya Propulsion Works', city:'Nagoya', country:'Japan', cc:'JP', lat:35.2, lon:136.9, div:'aero', type:'Propulsion', w:1.8, util:0.90, wfRaw:5800, risk:36, single:1, lead:10, note:'High-precision turbine and propulsion modules.' },
    { id:'F04', name:'Hyderabad Aero Components', city:'Hyderabad', country:'India', cc:'IN', lat:17.4, lon:78.5, div:'aero', type:'Components', w:1.0, util:0.82, wfRaw:4600, risk:38, single:1, lead:18, note:'Fast-growing aero components and machining base.' },
    { id:'F05', name:'Wichita Defense Electronics', city:'Wichita, KS', country:'United States', cc:'US', lat:37.7, lon:-97.3, div:'aero', type:'Defense electronics', w:1.4, util:0.87, wfRaw:4900, risk:44, single:2, lead:8, note:'Mission systems, radar and secure communications.' },
    { id:'F06', name:'Sheffield Advanced Metallics', city:'Sheffield', country:'United Kingdom', cc:'GB', lat:53.4, lon:-1.5, div:'aero', type:'Metallics', w:0.8, util:0.79, wfRaw:3400, risk:50, single:1, lead:16, note:'Superalloys and additive aerospace components.' },
    { id:'F07', name:'Dallas Space & Mission Systems', city:'Dallas, TX', country:'United States', cc:'US', lat:32.8, lon:-96.8, div:'aero', type:'Space systems', w:0.6, util:0.86, wfRaw:3100, risk:40, single:1, lead:9, note:'Satellite payloads and mission integration.' },
    { id:'F08', name:'Stuttgart Robotics Works', city:'Stuttgart', country:'Germany', cc:'DE', lat:48.8, lon:9.2, div:'auto', type:'Robotics', w:2.2, util:0.86, wfRaw:7800, risk:45, single:1, lead:9, note:'Flagship robotics and automation systems plant.' },
    { id:'F09', name:'Charlotte Motion Control', city:'Charlotte, NC', country:'United States', cc:'US', lat:35.2, lon:-80.8, div:'auto', type:'Motion control', w:1.9, util:0.84, wfRaw:6800, risk:35, single:1, lead:7, note:'Servo drives and high-efficiency motion systems.' },
    { id:'F10', name:'Suzhou Factory Automation', city:'Suzhou', country:'China', cc:'CN', lat:31.3, lon:120.6, div:'auto', type:'Automation systems', w:1.8, util:0.88, wfRaw:8900, risk:61, single:2, lead:11, note:'Largest automation assembly base; exposed to trade policy.' },
    { id:'F11', name:'Pune Automation Systems', city:'Pune', country:'India', cc:'IN', lat:18.5, lon:73.9, div:'auto', type:'Automation systems', w:1.2, util:0.81, wfRaw:5200, risk:38, single:1, lead:16, note:'Regional automation hub with expansion land bank.' },
    { id:'F12', name:'Brno Servo Drives', city:'Brno', country:'Czechia', cc:'CZ', lat:49.2, lon:16.6, div:'auto', type:'Servo drives', w:0.9, util:0.83, wfRaw:3900, risk:43, single:1, lead:10, note:'Precision drives and electronics for European OEMs.' },
    { id:'F13', name:'Monterrey Controls Assembly', city:'Monterrey', country:'Mexico', cc:'MX', lat:25.7, lon:-100.3, div:'auto', type:'Controls assembly', w:0.9, util:0.86, wfRaw:4700, risk:42, single:1, lead:6, note:'USMCA regional controls assembly.' },
    { id:'F14', name:'Osaka Precision Sensors', city:'Osaka', country:'Japan', cc:'JP', lat:34.7, lon:135.5, div:'auto', type:'Sensors', w:0.5, util:0.90, wfRaw:3100, risk:34, single:2, lead:8, note:'High-mix optical and position sensors.' },
    { id:'F15', name:'Curitiba Automation Integration', city:'Curitiba', country:'Brazil', cc:'BR', lat:-25.4, lon:-49.3, div:'auto', type:'Integration', w:0.2, util:0.74, wfRaw:2000, risk:52, single:0, lead:19, note:'Regional integration and service hub.' },
    { id:'F16', name:'Arnhem Grid Transformers', city:'Arnhem', country:'Netherlands', cc:'NL', lat:51.98, lon:5.9, div:'energy', type:'Grid transformers', w:1.9, util:0.89, wfRaw:5200, risk:54, single:1, lead:20, note:'Large power transformers; European grid bottleneck asset.' },
    { id:'F17', name:'Gdańsk Wind Components', city:'Gdańsk', country:'Poland', cc:'PL', lat:54.4, lon:18.6, div:'energy', type:'Wind components', w:1.4, util:0.84, wfRaw:4800, risk:47, single:1, lead:14, note:'Nacelle and blade-root components for offshore wind.' },
    { id:'F18', name:'Chennai Solar Inverters', city:'Chennai', country:'India', cc:'IN', lat:13.1, lon:80.3, div:'energy', type:'Solar inverters', w:1.2, util:0.86, wfRaw:5400, risk:36, single:1, lead:15, note:'Utility-scale inverters and power electronics.' },
    { id:'F19', name:'Monterrey Energy Storage', city:'Monterrey', country:'Mexico', cc:'MX', lat:25.6, lon:-100.4, div:'energy', type:'Energy storage', w:1.0, util:0.78, wfRaw:3800, risk:44, single:1, lead:7, note:'Battery enclosure and grid-scale storage systems.' },
    { id:'F20', name:'Greenville Power Conversion', city:'Greenville, SC', country:'United States', cc:'US', lat:34.85, lon:-82.4, div:'energy', type:'Power conversion', w:1.0, util:0.88, wfRaw:3900, risk:36, single:1, lead:6, note:'High-efficiency converters for data centers and grids.' },
    { id:'F21', name:'Bilbao Hydrogen Systems', city:'Bilbao', country:'Spain', cc:'ES', lat:43.3, lon:-2.9, div:'energy', type:'Electrolyzers', w:0.5, util:0.67, wfRaw:2600, risk:56, single:1, lead:17, note:'Early-scale electrolyzer stack manufacturing.' },
    { id:'F22', name:'Dalian Battery Modules', city:'Dalian', country:'China', cc:'CN', lat:39.0, lon:121.6, div:'energy', type:'Battery modules', w:0.4, util:0.72, wfRaw:3600, risk:65, single:1, lead:16, note:'Grid battery modules for Asian markets.' },
    { id:'F23', name:'Detroit Mobility Systems', city:'Detroit, MI', country:'United States', cc:'US', lat:42.3, lon:-83.0, div:'mobility', type:'Powertrain', w:1.8, util:0.82, wfRaw:5800, risk:44, single:1, lead:8, note:'Powertrain and drivetrain systems for North American OEMs.' },
    { id:'F24', name:'Wolfsburg EV Chassis', city:'Wolfsburg', country:'Germany', cc:'DE', lat:52.4, lon:10.8, div:'mobility', type:'EV chassis', w:1.5, util:0.78, wfRaw:6200, risk:52, single:1, lead:10, note:'EV chassis and structural modules; higher fixed-cost exposure.' },
    { id:'F25', name:'Ulsan Battery Modules', city:'Ulsan', country:'South Korea', cc:'KR', lat:35.5, lon:129.3, div:'mobility', type:'Battery modules', w:1.3, util:0.88, wfRaw:4800, risk:42, single:2, lead:12, note:'High-volume battery module and pack assembly.' },
    { id:'F26', name:'Guangzhou Mobility Components', city:'Guangzhou', country:'China', cc:'CN', lat:23.1, lon:113.3, div:'mobility', type:'Components', w:1.1, util:0.84, wfRaw:5600, risk:63, single:1, lead:13, note:'Mobility components for Chinese and ASEAN OEMs.' },
    { id:'F27', name:'San Luis Potosí Castings', city:'San Luis Potosí', country:'Mexico', cc:'MX', lat:22.2, lon:-101.0, div:'mobility', type:'Castings', w:0.9, util:0.80, wfRaw:4100, risk:40, single:1, lead:7, note:'Aluminium castings and machining for USMCA.' },
    { id:'F28', name:'Ostrava Axle Systems', city:'Ostrava', country:'Czechia', cc:'CZ', lat:49.8, lon:18.3, div:'mobility', type:'Axles', w:0.6, util:0.76, wfRaw:3400, risk:46, single:1, lead:10, note:'Axle and driveline systems for European OEMs.' },
    { id:'F29', name:'Rayong Powertrain Assembly', city:'Rayong', country:'Thailand', cc:'TH', lat:12.7, lon:101.1, div:'mobility', type:'Powertrain assembly', w:0.6, util:0.71, wfRaw:2200, risk:49, single:1, lead:14, note:'ASEAN powertrain assembly and export hub.' },
    { id:'F30', name:'Hillsboro Wafer-Fab Equipment', city:'Hillsboro, OR', country:'United States', cc:'US', lat:45.5, lon:-123.0, div:'semi', type:'Wafer-fab equipment', w:1.7, util:0.91, wfRaw:4200, risk:40, single:2, lead:16, note:'Leading-edge deposition and etch equipment.' },
    { id:'F31', name:'Hsinchu Advanced Packaging', city:'Hsinchu', country:'Taiwan', cc:'TW', lat:24.8, lon:121.0, div:'semi', type:'Advanced packaging', w:1.4, util:0.93, wfRaw:4800, risk:78, single:3, lead:10, note:'Critical advanced-packaging hub; concentrated geographic risk.' },
    { id:'F32', name:'Kumamoto Metrology', city:'Kumamoto', country:'Japan', cc:'JP', lat:32.8, lon:130.7, div:'semi', type:'Metrology', w:1.1, util:0.88, wfRaw:3500, risk:44, single:1, lead:12, note:'Optical metrology and inspection systems.' },
    { id:'F33', name:'Dresden Lithography Optics', city:'Dresden', country:'Germany', cc:'DE', lat:51.05, lon:13.7, div:'semi', type:'Lithography optics', w:0.9, util:0.86, wfRaw:2900, risk:42, single:1, lead:14, note:'Ultra-precision optics and wafer-stage modules.' },
    { id:'F34', name:'Singapore Precision Modules', city:'Singapore', country:'Singapore', cc:'SG', lat:1.35, lon:103.8, div:'semi', type:'Precision modules', w:0.8, util:0.89, wfRaw:2800, risk:38, single:1, lead:11, note:'Precision modules and regional distribution.' },
    { id:'F35', name:'Penang Test & Assembly', city:'Penang', country:'Malaysia', cc:'MY', lat:5.4, lon:100.3, div:'semi', type:'Test & assembly', w:0.7, util:0.84, wfRaw:2600, risk:40, single:1, lead:13, note:'Test, burn-in and assembly services.' },
    { id:'F36', name:'Utrecht Surgical Robotics', city:'Utrecht', country:'Netherlands', cc:'NL', lat:52.1, lon:5.1, div:'medical', type:'Surgical robotics', w:1.3, util:0.84, wfRaw:3200, risk:38, single:1, lead:11, note:'Surgical robotics and precision instruments.' },
    { id:'F37', name:'Rochester Diagnostics & Imaging', city:'Rochester, MN', country:'United States', cc:'US', lat:44.0, lon:-92.5, div:'medical', type:'Diagnostics', w:1.3, util:0.86, wfRaw:4100, risk:34, single:1, lead:7, note:'Diagnostics hardware and imaging subsystems.' },
    { id:'F38', name:'Singapore Medical Devices', city:'Singapore', country:'Singapore', cc:'SG', lat:1.3, lon:103.85, div:'medical', type:'Medical devices', w:0.9, util:0.85, wfRaw:2700, risk:32, single:1, lead:9, note:'Sterile single-use devices and catheters.' },
    { id:'F39', name:'Pune Precision Disposables', city:'Pune', country:'India', cc:'IN', lat:18.6, lon:73.8, div:'medical', type:'Disposables', w:0.8, util:0.79, wfRaw:3200, risk:40, single:1, lead:15, note:'Precision disposables and packaging.' },
    { id:'F40', name:'San José Sterile Assemblies', city:'San José', country:'Costa Rica', cc:'CR', lat:9.9, lon:-84.1, div:'medical', type:'Sterile assemblies', w:0.6, util:0.88, wfRaw:2600, risk:38, single:1, lead:10, note:'Sterile assembly and near-shore supply to US hospitals.' },
    { id:'F41', name:'Kobe Implant Systems', city:'Kobe', country:'Japan', cc:'JP', lat:34.7, lon:135.2, div:'medical', type:'Implant systems', w:0.55, util:0.86, wfRaw:2400, risk:36, single:1, lead:12, note:'Orthopaedic implants and precision coatings.' },
    { id:'F42', name:'Berlin Digital Health Hardware', city:'Berlin', country:'Germany', cc:'DE', lat:52.5, lon:13.4, div:'medical', type:'Digital health', w:0.35, util:0.74, wfRaw:1100, risk:44, single:0, lead:8, note:'Connected care devices and diagnostic sensors.' }
  ];

  D.suppliers = [
    { id:'S01', name:'Helix Rare Earths', city:'Ganzhou', country:'China', lat:25.8, lon:114.9, commodity:'Rare-earth magnets', spend:480, single:true, tier:2, risk:78, facilities:['F10','F14','F25','F26'], note:'Only qualified heavy rare-earth magnet source for three divisions.' },
    { id:'S02', name:'Kestrel Semiconductor', city:'Hsinchu', country:'Taiwan', lat:24.9, lon:120.9, commodity:'Power semiconductors', spend:620, single:true, tier:1, risk:72, facilities:['F10','F16','F18','F30','F31'], note:'Single-source SiC/GaN power devices across four divisions.' },
    { id:'S03', name:'Nordic Alloy Works', city:'Gothenburg', country:'Sweden', lat:57.7, lon:12.0, commodity:'Specialty steel', spend:340, single:false, tier:1, risk:28, facilities:['F02','F06','F17'], note:'Dual-qualified high-strength alloy plate.' },
    { id:'S04', name:'Solis Battery Cells', city:'Cheonan', country:'South Korea', lat:36.8, lon:127.1, commodity:'Battery cells', spend:560, single:true, tier:1, risk:58, facilities:['F23','F24','F25'], note:'Single-source high-nickel cells for mobility.' },
    { id:'S05', name:'Bharat Precision Castings', city:'Pune', country:'India', lat:18.6, lon:73.8, commodity:'Investment castings', spend:290, single:false, tier:1, risk:45, facilities:['F04','F11','F39'], note:'Dual-qualified structural castings.' },
    { id:'S06', name:'Rhein Chemie', city:'Ludwigshafen', country:'Germany', lat:49.5, lon:8.4, commodity:'Specialty polymers', spend:310, single:false, tier:1, risk:26, facilities:['F08','F24','F36'], note:'High-performance polymers and sealants.' },
    { id:'S07', name:'Andes Copper', city:'Antofagasta', country:'Chile', lat:-23.6, lon:-70.4, commodity:'Copper', spend:440, single:false, tier:2, risk:38, facilities:['F16','F20','F34'], note:'LME-indexed copper cathode and wire rod.' },
    { id:'S08', name:'Gulf Petrochem', city:'Jubail', country:'Saudi Arabia', lat:27.0, lon:49.7, commodity:'Engineering resins', spend:270, single:false, tier:1, risk:42, facilities:['F12','F17','F38'], note:'Dual-qualified resins and composites.' },
    { id:'S09', name:'Tokyo Micro Optics', city:'Tokyo', country:'Japan', lat:35.7, lon:139.7, commodity:'Precision optics', spend:230, single:true, tier:1, risk:36, facilities:['F03','F14','F32','F41'], note:'Single-source coated optics and lens stacks.' },
    { id:'S10', name:'Pacific Connectors', city:'Singapore', country:'Singapore', lat:1.35, lon:103.8, commodity:'Precision connectors', spend:210, single:false, tier:1, risk:30, facilities:['F10','F31','F34'], note:'Dual-qualified high-density connectors.' },
    { id:'S11', name:'Cascade Composites', city:'Vancouver', country:'Canada', lat:49.3, lon:-123.1, commodity:'Carbon composites', spend:190, single:false, tier:1, risk:22, facilities:['F01','F02','F07'], note:'Aerospace prepreg and structural composites.' },
    { id:'S12', name:'Verde Aluminium', city:'Belém', country:'Brazil', lat:-1.45, lon:-48.5, commodity:'Low-carbon aluminium', spend:250, single:false, tier:2, risk:40, facilities:['F15','F20','F27'], note:'Low-carbon billet and extrusion.' },
    { id:'S13', name:'Fujian Magnetics', city:'Xiamen', country:'China', lat:24.5, lon:118.1, commodity:'Soft magnetics', spend:300, single:false, tier:2, risk:64, facilities:['F10','F14','F29'], note:'Dual-qualified ferrites and laminated cores.' },
    { id:'S14', name:'AeroFasteners', city:'Hartford, CT', country:'United States', lat:41.8, lon:-72.7, commodity:'Aerospace fasteners', spend:180, single:false, tier:1, risk:20, facilities:['F01','F05','F07'], note:'Dual-qualified titanium and specialty fasteners.' },
    { id:'S15', name:'MediPure Polymers', city:'Cork', country:'Ireland', lat:51.9, lon:-8.5, commodity:'Medical polymers', spend:160, single:true, tier:1, risk:34, facilities:['F36','F38','F40','F41'], note:'Single-source USP Class VI polymers.' },
    { id:'S16', name:'Baltic Electronics', city:'Tallinn', country:'Estonia', lat:59.4, lon:24.8, commodity:'PCBA', spend:140, single:false, tier:1, risk:32, facilities:['F08','F12','F33'], note:'Dual-qualified high-reliability PCBA.' },
    { id:'S17', name:'Cape Logistics', city:'Cape Town', country:'South Africa', lat:-33.9, lon:18.4, commodity:'Ocean logistics', spend:120, single:false, tier:'service', risk:48, facilities:['F02','F16','F21'], note:'Southern-hemisphere ocean and project cargo.' },
    { id:'S18', name:'Pacific Rim Shipping', city:'Singapore', country:'Singapore', lat:1.25, lon:103.9, commodity:'Ocean logistics', spend:210, single:false, tier:'service', risk:52, facilities:['F01','F10','F30','F34'], note:'Trans-Pacific container and expedited freight.' },
    { id:'S19', name:'Lowland Gas & Power', city:'Rotterdam', country:'Netherlands', lat:51.9, lon:4.5, commodity:'Power & gas', spend:330, single:false, tier:'service', risk:60, facilities:['F16','F21','F36'], note:'European power and gas supply for energy-intensive sites.' },
    { id:'S20', name:'Gulf Energy Supply', city:'Dubai', country:'United Arab Emirates', lat:25.2, lon:55.3, commodity:'Power & gas', spend:190, single:false, tier:'service', risk:44, facilities:['F18','F19','F39'], note:'Regional power supply and backup generation.' }
  ];
  D.totalSuppliers = 2400;
  D.supplierSpendTop = D.suppliers.reduce((s, x) => s + x.spend, 0);

  D.markets = [
    { id:'M01', name:'North America', lat:39.0, lon:-98.0, rev:15.8, growth:0.024, tariff:0.041, risk:38, note:'Largest market; USMCA localization and defense demand.' },
    { id:'M02', name:'Europe', lat:50.0, lon:10.0, rev:12.4, growth:0.022, tariff:0.031, risk:54, note:'Energy cost volatility and grid investment cycle.' },
    { id:'M03', name:'China', lat:34.0, lon:108.0, rev:6.9, growth:0.041, tariff:0.062, risk:62, note:'Localization pressure and industrial policy exposure.' },
    { id:'M04', name:'India', lat:21.0, lon:78.0, rev:2.6, growth:0.078, tariff:0.021, risk:35, note:'Fastest-growing major market; rail, grid and aero demand.' },
    { id:'M05', name:'Japan', lat:36.0, lon:138.0, rev:3.1, growth:0.028, tariff:0.022, risk:30, note:'High-value precision and medical demand.' },
    { id:'M06', name:'South Korea', lat:36.5, lon:127.8, rev:1.9, growth:0.036, tariff:0.024, risk:44, note:'Semiconductor and battery supply-chain cluster.' },
    { id:'M07', name:'ASEAN', lat:2.0, lon:105.0, rev:2.3, growth:0.052, tariff:0.033, risk:34, note:'Supply-chain diversification beneficiary.' },
    { id:'M08', name:'Middle East', lat:25.0, lon:50.0, rev:1.6, growth:0.056, tariff:0.028, risk:46, note:'Grid, hydrogen and energy services opportunities.' },
    { id:'M09', name:'Latin America', lat:-12.0, lon:-55.0, rev:1.1, growth:0.034, tariff:0.044, risk:51, note:'Near-shore manufacturing and currency volatility.' },
    { id:'M10', name:'Africa', lat:2.0, lon:22.0, rev:0.3, growth:0.048, tariff:0.039, risk:58, note:'Early-stage mining and grid infrastructure demand.' }
  ];

  D.indicators = [
    { name:'Global manufacturing PMI', value:'52.4', signal:'Expansion', pct:68, trend:'up', note:'New orders above 50 for five months.' },
    { name:'Machine-tool orders', value:'+7.8% YoY', signal:'Accelerating', pct:72, trend:'up', note:'Capacity expansion intentions turning positive.' },
    { name:'Semiconductor book-to-bill', value:'1.08', signal:'Above parity', pct:61, trend:'up', note:'Advanced packaging remains sold out through Q3 2027.' },
    { name:'Global freight rate index', value:'1,284', signal:'Easing', pct:43, trend:'down', note:'Still 18% above pre-2025 levels; chokepoint risk elevated.' },
    { name:'EU power forwards', value:'€74/MWh', signal:'Risk', pct:77, trend:'up', note:'Winter supply premium and industrial demand recovery.' },
    { name:'Trade-policy momentum', value:'64/100', signal:'Elevated', pct:64, trend:'up', note:'Tariff proposals rising across three major markets.' }
  ];

  /* Disruption & opportunity event stream. All exposures are cumulative over the stated window and synthetic. */
  D.events = [
    {
      id:'E01', time:'30 Dec · 14:12', category:'Logistics', severity:'High', direction:'risk', horizon:6, confidence:0.91,
      title:'Red Sea chokepoint closure lengthens Europe-bound routes',
      location:'Bab el-Mandeb → Suez → Rotterdam',
      summary:'Carrier advisories confirm a 12-day diversion around the Cape of Good Hope for Europe-bound container traffic. Six Meridian plants depend on components on the affected strings.',
      signal:{ source:'Carrier AIS anomaly + 2 freight forwarders', detail:'Transit times +11.8 days; 14 containers holding power-electronics and precision optics.', confidence:0.91, lead:'6 hours ahead of carrier notice' },
      dependencies:['S18 Pacific Rim Shipping','F16 Arnhem','F08 Stuttgart','F31 Hsinchu','M02 Europe'],
      exposure:{ ebitda:310, revenue:1850, ev:682, window:6, note:'Cumulative EBITDA at risk: expedite premiums, line starvation and late-delivery penalties.' },
      options:[
        { name:'Reroute via Cape + expedited rail', desc:'Contract 1,200 TEU on Cape routing and rail from Algeciras to Munich.', cost:64, residual:0.18, time:5, feasible:true },
        { name:'Air-freight critical components', desc:'Air-freight 14 priority containers and hold ocean for bulk.', cost:142, residual:0.08, time:4, feasible:true },
        { name:'Draw down regional safety stock', desc:'Release 3 weeks of buffer stock in Rotterdam and Stuttgart.', cost:28, residual:0.42, time:2, feasible:true }
      ],
      secondOrder:['Working capital rises $84M for 4 months under rerouting.','Air freight protects margin but adds 0.9% to Europe COGS.','Safety-stock release raises stockout risk at F08 to 19%.'],
      execution:['Rerouting confirmed with Pacific Rim Shipping; 1,200 TEU allocated.','Rail slots booked Algeciras → Munich; customs pre-cleared.','F08 and F16 production resequenced around revised arrival dates.','State verified: residual exposure 18% vs 100% unmitigated.']
    },
    {
      id:'E02', time:'30 Dec · 13:48', category:'Supplier failure', severity:'Critical', direction:'risk', horizon:4, confidence:0.94,
      title:'Kestrel Semiconductor halts output after fab power incident',
      location:'Hsinchu, Taiwan',
      summary:'A substation fire has stopped Kestrel’s SiC/GaN line for an estimated 12–16 weeks. Kestrel is Meridian’s sole qualified source for power semiconductors used in four divisions.',
      signal:{ source:'Tier-1 supplier portal + satellite thermal anomaly', detail:'Fab utilization dropped from 91% to 0% at 13:40 local; no restart date issued.', confidence:0.94, lead:'38 hours ahead of formal notice' },
      dependencies:['S02 Kestrel Semiconductor','F31 Hsinchu','F10 Suzhou','F18 Chennai','F16 Arnhem','F30 Hillsboro','M01 North America','M02 Europe'],
      exposure:{ ebitda:420, revenue:1450, ev:924, window:4, note:'Line starvation across grid inverters, automation drives and mobility power modules.' },
      options:[
        { name:'Bridge inventory + expedite alternate line', desc:'Allocate Kestrel wafer bank, expedite 8-week buffer from distributor, air-freight allocation.', cost:38, residual:0.38, time:3, feasible:true },
        { name:'Qualify alternate supplier', desc:'Fast-track qualification of second SiC source using existing automotive-grade die bank.', cost:72, residual:0.20, time:6, feasible:false },
        { name:'Re-engineer to dual-source part', desc:'Redesign power module around alternate package and requalify four customer programs.', cost:115, residual:0.10, time:9, feasible:false }
      ],
      secondOrder:['Bridge inventory protects $0.57B EBITDA but lifts inventory $110M.','Alternate qualification creates durable dual-source position by Q3 2027.','Customer expedite premiums could fund 60% of qualification cost.'],
      execution:['Wafer bank released; 38,000 units allocated to F16, F18 and F10.','Air freight booked for 8-week bridge; alternate distributor PO released.','Customer communications issued for 3 at-risk programs.','State verified: residual exposure 38%; alternate qualification launched separately.']
    },
    {
      id:'E03', time:'30 Dec · 12:05', category:'Trade policy', severity:'Critical', direction:'risk', horizon:24, confidence:0.82,
      title:'New 18% tariff proposed on imported precision components',
      location:'United States · Section 232 review',
      summary:'A draft action would raise effective tariffs on precision components and power electronics by 18 percentage points. The proposal enters a 45-day comment period before taking effect.',
      signal:{ source:'Federal Register docket + 3 congressional offices', detail:'Draft list covers 41 HS codes representing $4.2B of Meridian input spend.', confidence:0.82, lead:'45-day comment window' },
      dependencies:['F10 Suzhou','F14 Osaka','F25 Ulsan','F08 Stuttgart','M01 North America','S02 Kestrel Semiconductor','S01 Helix Rare Earths'],
      exposure:{ ebitda:980, revenue:4200, ev:2156, window:24, note:'Annualized tariff cost net of partial pass-through, plus volume elasticity.' },
      options:[
        { name:'Pass-through pricing to customers', desc:'Invoke index and tariff clauses; selective surcharges on affected product lines.', cost:15, residual:0.55, time:6, feasible:true },
        { name:'Accelerate localization + re-contract suppliers', desc:'Pull forward Monterrey and Pune projects; move 45% of exposed spend to USMCA/India sources.', cost:420, residual:0.28, time:18, feasible:true },
        { name:'Supplier re-contracting only', desc:'Renegotiate landed-cost terms with existing Asian suppliers; accept margin sharing.', cost:95, residual:0.65, time:9, feasible:true }
      ],
      secondOrder:['Localization reduces tariff exposure but adds $0.18B annual cost premium.','Aggressive pass-through risks 1.8% volume loss in North America.','Capital reallocation delays two lower-return growth projects by 6 months.'],
      execution:['Tariff clauses triggered for 62% of North America order book.','Monterrey line 2 and Pune casting cell fast-tracked; supplier RFQs released.','Sourcing team re-contracted 31% of exposed spend.','State verified: residual exposure 28%; payback 3.6 years.']
    },
    {
      id:'E04', time:'30 Dec · 10:36', category:'Energy', severity:'High', direction:'risk', horizon:6, confidence:0.88,
      title:'European power spike raises industrial energy bills 65%',
      location:'Germany · Netherlands · Poland',
      summary:'A cold-weather supply squeeze and reduced French nuclear availability have pushed day-ahead and forward power prices sharply higher for energy-intensive plants.',
      signal:{ source:'ENTSO-E flow data + forward curve', detail:'German baseload forwards +65% for Q1; Dutch gas storage at 61%.', confidence:0.88, lead:'9 days ahead of tariff resets' },
      dependencies:['S19 Lowland Gas & Power','F16 Arnhem','F08 Stuttgart','F17 Gdańsk','M02 Europe'],
      exposure:{ ebitda:240, revenue:0, ev:528, window:6, note:'Direct energy cost increase net of hedges and curtailment flexibility.' },
      options:[
        { name:'Forward hedge remainder of winter', desc:'Layer fixed-price power and gas contracts for 70% of exposed load through Q2.', cost:26, residual:0.20, time:2, feasible:true },
        { name:'Curtail low-margin shifts', desc:'Move 14 shifts to off-peak weekends and defer non-critical furnace runs.', cost:42, residual:0.42, time:1, feasible:true },
        { name:'Sign 3-year PPA / self-generation', desc:'Contract new cogeneration capacity and fixed-price renewable PPA.', cost:118, residual:0.10, time:12, feasible:false }
      ],
      secondOrder:['Hedging locks in cost but forgives upside if prices reverse.','Curtailment delays $46M of energy-system deliveries by 3 weeks.','F17 and F16 have the highest energy intensity per revenue dollar.'],
      execution:['Forward hedge executed for 70% of winter load.','Furnace schedule rebalanced across F08 and F17.','Energy desk monitoring daily against hedge bands.','State verified: residual exposure 20%; cost within delegated limit.']
    },
    {
      id:'E05', time:'30 Dec · 09:20', category:'Currency', severity:'Medium', direction:'risk', horizon:12, confidence:0.79,
      title:'Euro depreciates 12% against the dollar in six weeks',
      location:'EUR / USD',
      summary:'A widening rate differential has moved EUR/USD to 0.94. Translation exposure is manageable, but euro-denominated cost recovery and hedging roll-off create a margin gap.',
      signal:{ source:'FX spot/forward + treasury exposure engine', detail:'12% move; 58% of hedge book expires within 90 days.', confidence:0.79, lead:'Real-time' },
      dependencies:['M02 Europe','F08 Stuttgart','F24 Wolfsburg','F16 Arnhem','F36 Utrecht'],
      exposure:{ ebitda:205, revenue:320, ev:451, window:12, note:'Transaction and translation impact after natural hedges.' },
      options:[
        { name:'Extend FX hedge + natural hedge', desc:'Roll 80% of exposure for 12 months and shift euro-denominated sourcing.', cost:44, residual:0.22, time:2, feasible:true },
        { name:'Local price adjustments', desc:'Raise euro-list prices 3–4% and tighten discount governance.', cost:18, residual:0.48, time:6, feasible:true },
        { name:'Accept translation exposure', desc:'No action; report at spot and preserve pricing flexibility.', cost:0, residual:1.0, time:1, feasible:true }
      ],
      secondOrder:['Hedging costs rise as forward points widen.','Euro price increases risk share loss in price-sensitive automation lines.','Natural hedge lowers dollar debt capacity by $0.2B.'],
      execution:['Hedge book extended to 80% coverage for 12 months.','Euro-denominated sourcing increased at F08 and F16.','Treasury mandate updated; no speculative positions opened.','State verified: residual exposure 22%.']
    },
    {
      id:'E06', time:'30 Dec · 08:05', category:'Demand', severity:'High', direction:'risk', horizon:12, confidence:0.76,
      title:'Global light-vehicle forecast cut 9% for FY2027',
      location:'North America · Europe · China',
      summary:'Three OEM customers have reduced scheduled call-offs as EV incentive changes and inventory normalization pull forward fewer orders. Precision Mobility utilization could fall below 75%.',
      signal:{ source:'OEM call-off files + dealer inventory data', detail:'FY2027 light-vehicle outlook cut 9%; Meridian order book down 6.4% in four weeks.', confidence:0.76, lead:'7 weeks ahead of production cuts' },
      dependencies:['M01 North America','M02 Europe','M03 China','F23 Detroit','F24 Wolfsburg','F26 Guangzhou','F27 San Luis Potosí'],
      exposure:{ ebitda:460, revenue:1900, ev:1012, window:12, note:'Contribution margin loss and fixed-cost underabsorption in Mobility.' },
      options:[
        { name:'Repurpose capacity to defense & hybrid', desc:'Shift two lines to defense electronics and hybrid powertrain modules with existing customers.', cost:76, residual:0.32, time:9, feasible:true },
        { name:'Demand incentives & mix', desc:'Fund customer incentives and accelerate aftermarket bundles to defend volume.', cost:58, residual:0.65, time:4, feasible:true },
        { name:'Shift reduction & restructuring', desc:'Reduce temporary labor and consolidate to three lines; take $85M restructuring charge.', cost:110, residual:0.50, time:3, feasible:true }
      ],
      secondOrder:['Repurposing protects margin but depends on defense customer qualification.','Restructuring improves break-even by $95M but risks launch quality.','Incentives preserve share at the cost of price realization.'],
      execution:['Two Mobility lines re-sequenced for hybrid and defense modules.','OEM agreements amended; workforce plan released.','Capacity redeployment tracked at 78% of target.','State verified: residual exposure 32%.']
    },
    {
      id:'E07', time:'30 Dec · 07:44', category:'Logistics', severity:'Medium', direction:'risk', horizon:4, confidence:0.93,
      title:'Labor action closes LA / Long Beach port gates for 9 days',
      location:'Los Angeles · Long Beach',
      summary:'Dockworkers have set up pickets at three terminals. Inbound components for Auburn, Hillsboro and Suzhou transshipment are delayed; demurrage costs are accruing.',
      signal:{ source:'Port authority status + terminal appointment data', detail:'Gate appointments cancelled for 72 hours; 6 vessels waiting at anchorage.', confidence:0.93, lead:'18 hours ahead of public notice' },
      dependencies:['S18 Pacific Rim Shipping','F01 Auburn','F30 Hillsboro','F10 Suzhou','F34 Singapore','M01 North America'],
      exposure:{ ebitda:165, revenue:720, ev:363, window:4, note:'Demurrage, expedited freight and line starvation at two North American plants.' },
      options:[
        { name:'Reroute to Houston / Vancouver + rail', desc:'Divert six containers to Houston and Vancouver; rail to Auburn and Hillsboro.', cost:32, residual:0.24, time:3, feasible:true },
        { name:'Pre-position inventory', desc:'Release 10 days of safety stock from Reno and DallasDCs.', cost:24, residual:0.40, time:2, feasible:true },
        { name:'Air freight priority components', desc:'Air-freight 22 priority SKUs to protect Auburn and Hillsboro schedules.', cost:58, residual:0.14, time:1, feasible:true }
      ],
      secondOrder:['Air freight adds $34M cost but protects $0.3B of revenue.','Port congestion could spill into Vancouver and Houston within a week.','Inventory buffer release lowers service levels in May.'],
      execution:['Six containers diverted to Houston and Vancouver.','Rail and drayage bookings confirmed; customer updates sent.','Auburn and Hillsboro schedules protected for 11 days.','State verified: residual exposure 14%.']
    },
    {
      id:'E08', time:'30 Dec · 07:10', category:'Opportunity', severity:'Opportunity', direction:'upside', horizon:12, confidence:0.84,
      title:'Grid capex supercycle lifts transformer demand 22%',
      location:'North America · Europe · Middle East',
      summary:'Utility capital plans and data-center interconnections have pulled forward transformer and grid-electronics orders. Arnhem and Greenville have limited surge capacity.',
      signal:{ source:'Utility capex disclosures + quote pipeline', detail:'Qualified pipeline +$1.4B in 60 days; lead times in the industry extend to 48 months.', confidence:0.84, lead:'Two quarters ahead of revenue' },
      dependencies:['F16 Arnhem','F20 Greenville','F18 Chennai','M01 North America','M02 Europe','M08 Middle East'],
      exposure:{ ebitda:280, revenue:1400, ev:616, window:12, upside:true, note:'Incremental contribution from price and volume capture on qualified pipeline.' },
      options:[
        { name:'Premium allocation + selective orders', desc:'Prioritize highest-margin orders and reprice spot volume to market.', cost:34, residual:0.18, time:3, feasible:true },
        { name:'Release surge capacity (second shift)', desc:'Add second shift at Arnhem and Greenville, plus weekend maintenance coverage.', cost:52, residual:0.08, time:5, feasible:true },
        { name:'Accelerate transformer line expansion', desc:'Pull forward $180M capacity expansion by six months; adds 18 months of lead time.', cost:190, residual:0.0, time:12, feasible:true }
      ],
      secondOrder:['Surge capacity adds 7% fixed cost but captures 92% of upside.','Premium allocation may strain two strategic utility relationships.','Expansion creates capacity just as industry lead times normalize in 2029.'],
      execution:['Second shift released at Arnhem and Greenville.','13 surge orders accepted with premium allocation rules.','Customer contracts amended; capacity booked through Q4 2027.','State verified: 92% of upside captured.']
    }
  ];

  /* Capital allocation candidates. cost / npv in $M; ebitda = run-rate EBITDA at maturity ($M). */
  D.projects = [
    { id:'P01', name:'Pune precision campus', short:'Pune campus', category:'Manufacturing expansion', sub:'India', cost:1450, npv:520, irr:0.168, roic:0.142, risk:52, fit:5, ebitda:190, capacity:0.9, term:36, desc:'Greenfield precision machining and assembly campus serving aero, automation and grid customers.', prereq:null, lever:'footprint' },
    { id:'P02', name:'Monterrey regional hub', short:'Monterrey hub', category:'Manufacturing expansion', sub:'Mexico', cost:1150, npv:360, irr:0.151, roic:0.130, risk:46, fit:5, ebitda:150, capacity:0.8, term:30, desc:'USMCA hub for controls, energy storage and mobility modules; reduces tariff exposure.', prereq:null, lever:'footprint' },
    { id:'P03', name:'South Carolina energy line', short:'SC energy line', category:'Manufacturing expansion', sub:'United States', cost:980, npv:260, irr:0.140, roic:0.124, risk:40, fit:4, ebitda:120, capacity:0.6, term:30, desc:'Additional grid power-conversion line for utility and data-center demand.', prereq:null, lever:'footprint' },
    { id:'P04', name:'Dual-source critical components', short:'Dual-source program', category:'Manufacturing expansion', sub:'Resilience', cost:650, npv:170, irr:0.165, roic:0.140, risk:22, fit:5, ebitda:80, capacity:0.2, term:24, desc:'Qualify second sources for 14 single-source part families; lowers expected disruption loss.', prereq:null, lever:'diversification' },
    { id:'P05', name:'Lights-out machining network', short:'Lights-out network', category:'Automation', sub:'12 plants', cost:1250, npv:480, irr:0.192, roic:0.171, risk:35, fit:5, ebitda:205, capacity:0.4, term:30, desc:'Lights-out machining cells with automated tooling and in-line metrology.', prereq:null, lever:'automation' },
    { id:'P06', name:'AI visual inspection & scrap reduction', short:'AI inspection', category:'Automation', sub:'8 plants', cost:420, npv:185, irr:0.264, roic:0.220, risk:28, fit:4, ebitda:78, capacity:0.1, term:18, desc:'Computer-vision inspection systems reduce scrap and warranty escapes.', prereq:null, lever:'automation' },
    { id:'P07', name:'Aerospace robotics retrofit', short:'Aero robotics', category:'Automation', sub:'Aerospace', cost:680, npv:215, irr:0.175, roic:0.153, risk:42, fit:5, ebitda:102, capacity:0.2, term:30, desc:'Automated drilling, fastening and composite layup cells across three aero plants.', prereq:null, lever:'automation' },
    { id:'P08', name:'Digital twin scheduling platform', short:'Twin scheduling', category:'Automation', sub:'Enterprise', cost:340, npv:120, irr:0.180, roic:0.160, risk:30, fit:4, ebitda:52, capacity:0.1, term:24, desc:'AI scheduling and digital twin platform across 42 plants; improves OEE and delivery.', prereq:null, lever:'automation' },
    { id:'P09', name:'High-efficiency furnace upgrades', short:'Furnace upgrades', category:'Automation', sub:'5 plants', cost:510, npv:150, irr:0.158, roic:0.140, risk:25, fit:4, ebitda:71, capacity:0.0, term:24, desc:'Electric and hydrogen-ready furnaces cut energy intensity 18% and carbon 22%.', prereq:null, lever:'automation' },
    { id:'P10', name:'Next-gen power electronics (SiC/GaN)', short:'Power electronics R&D', category:'R&D', sub:'Energy & semi', cost:900, npv:310, irr:0.172, roic:0.148, risk:68, fit:5, ebitda:140, capacity:0.0, term:42, desc:'Next-generation power modules for grid, mobility and data-center applications.', prereq:null, lever:'pricing' },
    { id:'P11', name:'Autonomous mobile robot platform', short:'AMR platform', category:'R&D', sub:'Automation', cost:620, npv:150, irr:0.143, roic:0.122, risk:62, fit:4, ebitda:74, capacity:0.0, term:36, desc:'Common autonomous mobile robot platform and fleet software.', prereq:null, lever:'pricing' },
    { id:'P12', name:'Sustainable aviation composites', short:'Aero composites R&D', category:'R&D', sub:'Aerospace', cost:750, npv:180, irr:0.138, roic:0.116, risk:58, fit:4, ebitda:92, capacity:0.0, term:48, desc:'Thermoplastic composites and recycled-fiber processes for next-gen narrowbody.', prereq:null, lever:'pricing' },
    { id:'P13', name:'Surgical robotics precision drives', short:'Surgical drives R&D', category:'R&D', sub:'Medical', cost:480, npv:130, irr:0.160, roic:0.138, risk:55, fit:4, ebitda:64, capacity:0.0, term:36, desc:'Miniature high-torque drives and sterile actuators for surgical robotics.', prereq:null, lever:'pricing' },
    { id:'P14', name:'India grid & automation entry', short:'India market entry', category:'Market entry', sub:'India', cost:560, npv:190, irr:0.186, roic:0.164, risk:60, fit:5, ebitda:86, capacity:0.3, term:24, desc:'Commercial entry into utility grid and automotive automation; leverages Pune campus.', prereq:'P01', lever:'footprint' },
    { id:'P15', name:'Middle East energy services JV', short:'Middle East JV', category:'Market entry', sub:'Middle East', cost:390, npv:105, irr:0.154, roic:0.136, risk:50, fit:4, ebitda:51, capacity:0.1, term:24, desc:'Joint venture for grid services and hydrogen project engineering.', prereq:null, lever:'footprint' },
    { id:'P16', name:'Japan medical OEM partnership', short:'Japan medical partnership', category:'Market entry', sub:'Japan', cost:420, npv:95, irr:0.136, roic:0.120, risk:44, fit:4, ebitda:49, capacity:0.1, term:24, desc:'Distribution and co-development partnership for surgical robotics in Japan.', prereq:null, lever:'footprint' },
    { id:'M01', name:'Acquire Nordic precision motion', short:'Nordic Precision', category:'Acquisitions', sub:'Sweden · $235M EBITDA', cost:2200, npv:560, irr:0.149, roic:0.131, risk:55, fit:5, ebitda:235, capacity:0.5, term:24, desc:'Adds high-precision motion and defense actuators; 9.4x EBITDA including synergies.', prereq:null, lever:'ma', ma:true },
    { id:'M02', name:'Acquire US defense electronics', short:'US Defense Electronics', category:'Acquisitions', sub:'United States · $188M EBITDA', cost:1800, npv:390, irr:0.138, roic:0.120, risk:64, fit:4, ebitda:188, capacity:0.3, term:24, desc:'Bolt-on secure communications and radar subsystems; 9.6x EBITDA.', prereq:null, lever:'ma', ma:true },
    { id:'M03', name:'Acquire German automation software', short:'German Automation Software', category:'Acquisitions', sub:'Germany · $142M EBITDA', cost:1400, npv:420, irr:0.178, roic:0.159, risk:48, fit:5, ebitda:142, capacity:0.1, term:18, desc:'Factory scheduling and simulation software; 9.9x EBITDA with revenue synergies.', prereq:null, lever:'ma', ma:true },
    { id:'M04', name:'Acquire India component supplier', short:'India Component Supplier', category:'Acquisitions', sub:'India · $95M EBITDA', cost:900, npv:180, irr:0.144, roic:0.126, risk:56, fit:4, ebitda:95, capacity:0.4, term:24, desc:'Captive castings and machining capacity supporting Pune campus; 9.5x EBITDA.', prereq:null, lever:'ma', ma:true }
  ];

  /* Value-creation opportunities. value = annual run-rate EBITDA at full deployment ($M).
     overlap factors are fractions of this initiative's value judged duplicative with another selected initiative. */
  D.opportunities = [
    { id:'V01', category:'Pricing', title:'Value-based pricing in aftermarket services', value:185, feasibility:82, time:6, capex:15, confidence:0.88, owner:'Chief Commercial Officer', desc:'Replace cost-plus service pricing with outcomes-based tiers across aero, medical and energy installed base.', how:'Segment 14,000 service contracts by downtime cost; migrate top 30% to availability-linked tiers; enforce discount floors.', formula:'0.9% price realization × $18.2B service revenue × 86% capture = $185M.', overlaps:[{id:'V02',f:0.20},{id:'V03',f:0.15}] },
    { id:'V02', category:'Pricing', title:'Dynamic pricing & discount governance', value:120, feasibility:88, time:4, capex:10, confidence:0.92, owner:'Chief Commercial Officer', desc:'AI price guidance and approval workflows eliminate margin leakage on configured orders.', how:'Deploy price guidance to 620 sales reps; require VP approval for discounts below floor; weekly leakage review.', formula:'0.55% of $21.8B configure-to-order revenue = $120M.', overlaps:[{id:'V03',f:0.10}] },
    { id:'V03', category:'Pricing', title:'Contractual tariff & index pass-through', value:155, feasibility:70, time:9, capex:5, confidence:0.82, owner:'Chief Commercial Officer', desc:'Embed commodity, tariff and FX index clauses in renewals and long-term agreements.', how:'Prioritize 180 contracts up for renewal; legal playbook and customer segmentation; quarterly index true-ups.', formula:'Recovers 40% of $0.39B annual trade/commodity exposure = $155M.', overlaps:[{id:'V01',f:0.12},{id:'V02',f:0.08}] },
    { id:'V04', category:'Procurement', title:'Should-cost engineering & design-to-cost', value:210, feasibility:76, time:12, capex:20, confidence:0.84, owner:'Chief Procurement Officer', desc:'Tear down top 40 cost drivers and redesign specifications with suppliers before sourcing.', how:'Cross-functional should-cost cells for castings, magnets, power electronics and optics; 40% dual-source targets.', formula:'3.1% reduction on $6.8B addressable direct spend = $210M.', overlaps:[{id:'V05',f:0.35},{id:'V06',f:0.15}] },
    { id:'V05', category:'Procurement', title:'Supplier consolidation & tail-spend reset', value:145, feasibility:90, time:5, capex:8, confidence:0.91, owner:'Chief Procurement Officer', desc:'Consolidate 2,400 suppliers to 1,900 and reset pricing on $1.8B tail spend.', how:'Cluster tail suppliers by category; competitive re-bid; renegotiate volume tiers with strategic partners.', formula:'8.1% saving on $1.8B tail spend = $145M.', overlaps:[{id:'V04',f:0.25}] },
    { id:'V06', category:'Procurement', title:'Commodity hedging & index-linked contracts', value:95, feasibility:84, time:4, capex:5, confidence:0.86, owner:'Treasurer', desc:'Systematic hedging and index-linked contracts reduce margin volatility on copper, aluminium and energy.', how:'Rolling 12-month hedge ladder for 65% of exposure; index-linked contracts for 70% of direct metals.', formula:'Reduces expected commodity cost drag by 11% = $95M.', overlaps:[{id:'V04',f:0.15}] },
    { id:'V07', category:'Production', title:'OEE & yield uplift program', value:190, feasibility:80, time:8, capex:45, confidence:0.86, owner:'Chief Operating Officer', desc:'Standard work, SMED and yield control lift OEE 5.5 points across 18 plants.', how:'Deploy lean playbook; daily management cadence; bottleneck debottlenecking; share best practice across plants.', formula:'5.5 pt OEE gain × $3.45B constrained output = $190M.', overlaps:[{id:'V08',f:0.30},{id:'V09',f:0.20},{id:'V14',f:0.20}] },
    { id:'V08', category:'Production', title:'Lights-out machining cells', value:165, feasibility:64, time:15, capex:320, confidence:0.78, owner:'Chief Operating Officer', desc:'Unmanned night-shift machining cells in four high-volume plants.', how:'Install 22 automated machining centers with pallet pools and in-line probing; redeploy 180 operators.', formula:'14% labor productivity + 8% throughput on $1.65B machining cost = $165M.', overlaps:[{id:'V07',f:0.25},{id:'V09',f:0.35},{id:'V12',f:0.30}] },
    { id:'V09', category:'Production', title:'Predictive maintenance & downtime elimination', value:110, feasibility:86, time:6, capex:35, confidence:0.88, owner:'Chief Operating Officer', desc:'Sensor retrofits and reliability analytics cut unplanned downtime 22%.', how:'Instrument 140 critical assets; remote reliability center; condition-based work orders.', formula:'22% fewer unplanned stops × $0.5B downtime cost = $110M.', overlaps:[{id:'V07',f:0.20},{id:'V08',f:0.30}] },
    { id:'V10', category:'Inventory', title:'Network inventory rebalancing', value:135, feasibility:88, time:5, capex:12, confidence:0.90, owner:'Chief Supply Chain Officer', desc:'Pool safety stock across regions and cut slow-moving SKUs while protecting service.', how:'Multi-echelon inventory optimization; 90-day SKU rationalization; weekly excess-and-obsolete review.', formula:'$1.2B inventory reduction × 11.25% carrying cost = $135M.', overlaps:[{id:'V11',f:0.25},{id:'V14',f:0.15}] },
    { id:'V11', category:'Inventory', title:'Regional buffer optimization', value:85, feasibility:78, time:8, capex:20, confidence:0.84, owner:'Chief Supply Chain Officer', desc:'Reposition buffers near chokepoints; reduce expedite spend without raising stockouts.', how:'Scenario-based buffer sizing for 14 critical part families; regional DC repositioning.', formula:'42% lower expedite and demurrage cost = $85M.', overlaps:[{id:'V10',f:0.30}] },
    { id:'V12', category:'Automation', title:'Robotic weld & finishing retrofit', value:150, feasibility:70, time:14, capex:260, confidence:0.80, owner:'Chief Operating Officer', desc:'Robotic welding and finishing cells in mobility and energy plants.', how:'Retrofit 9 weld lines and 4 finishing lines; standardize fixtures and offline programming.', formula:'18% conversion-cost reduction on $0.83B weld/finish spend = $150M.', overlaps:[{id:'V08',f:0.30},{id:'V13',f:0.15}] },
    { id:'V13', category:'Automation', title:'AI visual inspection & warranty avoidance', value:92, feasibility:86, time:7, capex:55, confidence:0.86, owner:'Chief Quality Officer', desc:'In-line vision inspection catches defects before shipment and reduces warranty escapes.', how:'Deploy 48 camera stations; train defect models by part family; close-loop SPC.', formula:'31% fewer escapes × $0.30B warranty and rework cost = $92M.', overlaps:[{id:'V07',f:0.15},{id:'V12',f:0.15}] },
    { id:'V14', category:'Automation', title:'Digital twin production scheduling', value:78, feasibility:84, time:9, capex:40, confidence:0.84, owner:'Chief Information Officer', desc:'Constraint-based scheduling connected to live plant data raises delivery and throughput.', how:'Integrate ERP/MES/APS across 42 plants; digital twin of bottleneck resources; exception-based scheduling.', formula:'2.1% throughput improvement on constrained lines + 9% lower overtime = $78M.', overlaps:[{id:'V07',f:0.20},{id:'V10',f:0.15}] },
    { id:'V15', category:'Market expansion', title:'India rail & grid entry', value:175, feasibility:62, time:20, capex:180, confidence:0.76, owner:'President, Energy Systems', desc:'Enter Indian utility grid and rail electrification with localized products and EPC partners.', how:'Localize 2 transformer and inverter platforms; sign 3 EPC channel partners; bid on 2 pilot tenders.', formula:'$0.58B revenue × 30% contribution after localization = $175M.', overlaps:[{id:'V16',f:0.15}] },
    { id:'V16', category:'Market expansion', title:'Middle East energy services', value:130, feasibility:58, time:18, capex:140, confidence:0.74, owner:'President, Energy Systems', desc:'Grid services and hydrogen project engineering through a regional joint venture.', how:'Form JV with local EPC; deploy 40 engineers; target utility-scale storage and grid upgrades.', formula:'$0.43B revenue × 30% contribution = $130M.', overlaps:[{id:'V15',f:0.10}] },
    { id:'V17', category:'Market expansion', title:'Medical aftermarket attach', value:105, feasibility:80, time:10, capex:25, confidence:0.85, owner:'President, Medical', desc:'Attach service contracts, consumables and upgrade paths to the installed surgical robotics base.', how:'Bundle service contracts at point of sale; consumable auto-replenishment; upgrade subscription tiers.', formula:'$0.46B installed-base revenue × 23% attach contribution = $105M.', overlaps:[{id:'V01',f:0.20}] }
  ];

  /* Pre-built strategic alternatives. External assumptions: demand 3.0, tariff 3.0, commodity 100. */
  D.strategies = [
    { id:'baseline', name:'Plan 2027', tagline:'Current plan, unchanged', desc:'The standing FY2027–31 plan: modest productivity, no incremental M&A, existing footprint.', scenario:{ demand:3.0, tariff:3.0, commodity:100, pricing:0, automation:0, diversification:0, footprint:0, capex:4.0, ma:0 }, tone:'#a8bbb5' },
    { id:'precision', name:'Precision Growth', tagline:'Price, automate, bolt on', desc:'Moderate automation and pricing discipline, disciplined M&A in motion and software, limited footprint shift.', scenario:{ demand:3.0, tariff:3.0, commodity:100, pricing:1.0, automation:0.6, diversification:25, footprint:20, capex:4.4, ma:2.4 }, tone:'#7fb2ff' },
    { id:'regionalize', name:'Regionalize & Automate', tagline:'Resilience through locality', desc:'Accelerated localization, strong dual-sourcing and automation; higher capex, lower tariff exposure and higher resilience.', scenario:{ demand:3.0, tariff:3.0, commodity:100, pricing:0.7, automation:0.9, diversification:65, footprint:55, capex:5.2, ma:0.8 }, tone:'#7fddc2' },
    { id:'acquire', name:'Acquire & Scale', tagline:'Buy growth at a premium', desc:'Largest M&A program, premium pricing and moderate automation; scale benefits with higher integration and balance-sheet risk.', scenario:{ demand:3.0, tariff:3.0, commodity:100, pricing:1.3, automation:0.5, diversification:20, footprint:15, capex:4.6, ma:5.0 }, tone:'#e8bb72' },
    { id:'fortress', name:'Fortress Balance Sheet', tagline:'Protect the downside', desc:'Low capital intensity, high diversification, sharp pricing and footprint; lower growth but strongest resilience and cash conversion.', scenario:{ demand:3.0, tariff:3.0, commodity:100, pricing:0.8, automation:0.3, diversification:75, footprint:35, capex:4.1, ma:0 }, tone:'#b9a3ff' }
  ];

  /* Pre-seeded governance actions and audit history for the Execution Center. */
  D.seedActions = [
    {
      id:'A01', ref:'MDR-2026-0142', title:'FY2027–31 capital plan — Stage 1 release', type:'Capital plan', value:1.40, unit:'B capex', owner:'CFO', sponsor:'CEO', status:'In execution', gate:2, progress:40, due:'Q2 2027',
      objective:'Fund maintenance, Growth 2.0 and automation wave 1 within the $4.0B annual envelope.',
      milestones:[
        { name:'Board approval of capital envelope', due:'Q4 2026', done:true },
        { name:'Stage 1 funding release ($1.4B)', due:'Q1 2027', done:true },
        { name:'Automation wave 1 purchase orders', due:'Q2 2027', done:false },
        { name:'First value verification review', due:'Q4 2027', done:false }
      ],
      kpis:[ {name:'Capex within envelope', target:'≤ $4.0B', current:'$1.4B released'}, {name:'Run-rate EBITDA from wave 1', target:'$145M', current:'$32M'} ],
      evidence:['Board resolution 2026-12-11','CFO funding memo 2026-12-18','Project gate 1 review — complete']
    },
    {
      id:'A02', ref:'MDR-2026-0148', title:'Dual-source critical electronics', type:'Resilience', value:0.38, unit:'B EBITDA protected', owner:'Chief Procurement Officer', sponsor:'COO', status:'In execution', gate:2, progress:55, due:'Q3 2027',
      objective:'Qualify second sources for power semiconductors and rare-earth magnets; reduce expected disruption loss.',
      milestones:[
        { name:'Supplier qualification plan approved', due:'Q4 2026', done:true },
        { name:'Second-source RFQ issued', due:'Q1 2027', done:true },
        { name:'First article approval', due:'Q2 2027', done:false },
        { name:'Volume ramp and hedge review', due:'Q3 2027', done:false }
      ],
      kpis:[ {name:'Single-source part families covered', target:'14', current:'9'}, {name:'Expected loss avoided', target:'$0.38B', current:'$0.14B'} ],
      evidence:['Resilience committee minutes 2026-12-09','RFQ package v3','Dual-source tracking dashboard']
    },
    {
      id:'A03', ref:'MDR-2026-0151', title:'Aftermarket pricing reset', type:'Pricing', value:0.42, unit:'B annual EBITDA', owner:'Chief Commercial Officer', sponsor:'CEO', status:'Awaiting authorization', gate:1, progress:15, due:'Q4 2027',
      objective:'Migrate top 30% of service contracts to value-based pricing and enforce discount floors.',
      milestones:[
        { name:'Executive sponsor authorization', due:'Jan 2027', done:false },
        { name:'Contract segmentation and playbook', due:'Q2 2027', done:false },
        { name:'Pilot in aero and medical service', due:'Q3 2027', done:false },
        { name:'Full rollout and value audit', due:'Q4 2027', done:false }
      ],
      kpis:[ {name:'Price realization', target:'+90 bps', current:'0 bps'}, {name:'Annual EBITDA impact', target:'$0.42B', current:'—'} ],
      evidence:['Commercial review 2026-12-15','Pricing diagnostic — 14,000 contracts']
    },
    {
      id:'A04', ref:'MDR-2026-0139', title:'Monterrey regional hub — construction', type:'Investment', value:1.15, unit:'B capex', owner:'COO', sponsor:'CEO', status:'In execution', gate:3, progress:65, due:'Q4 2027',
      objective:'Commission USMCA hub for controls, storage and mobility modules; reduce tariff exposure.',
      milestones:[
        { name:'Site acquisition and permits', due:'Q3 2026', done:true },
        { name:'Building shell and utilities', due:'Q1 2027', done:true },
        { name:'Line installation and commissioning', due:'Q3 2027', done:false },
        { name:'Customer PPAP and volume ramp', due:'Q4 2027', done:false }
      ],
      kpis:[ {name:'Localization of exposed spend', target:'45%', current:'21%'}, {name:'Project IRR', target:'≥ 15%', current:'15.1%'} ],
      evidence:['Investment committee approval 2026-06-24','Gate 2 construction review','Permit register MX-2026-044']
    },
    {
      id:'A05', ref:'MDR-2026-0117', title:'AI visual inspection — wave 1', type:'Investment', value:0.42, unit:'B capex', owner:'Chief Quality Officer', sponsor:'COO', status:'Verified', gate:5, progress:100, due:'Q4 2026',
      objective:'Deploy vision inspection in eight plants and verify scrap and warranty reduction.',
      milestones:[
        { name:'Model validation and MSA', due:'Q2 2026', done:true },
        { name:'Installation across 8 plants', due:'Q3 2026', done:true },
        { name:'Production validation', due:'Q4 2026', done:true },
        { name:'Independent value audit', due:'Q4 2026', done:true }
      ],
      kpis:[ {name:'Scrap reduction', target:'−18%', current:'−19.4%'}, {name:'Annual EBITDA run-rate', target:'$42M', current:'$44M'} ],
      evidence:['Quality audit QA-2026-118','Finance verification note FIN-2026-091','Board update December 2026']
    }
  ];

  D.seedAudit = [
    { id:'L01', ts:'2026-12-11 09:15', actor:'Board of Directors', role:'Governance', action:'Approved FY2027 capital envelope', detail:'$4.0B annual capex; delegated $250M per project within envelope.', ref:'MDR-2026-0142', status:'Approved' },
    { id:'L02', ts:'2026-12-15 14:40', actor:'Elena Voss', role:'Chief Strategy Officer', action:'Published Value Creation diagnostic', detail:'17 initiatives identified; $2.33B gross, de-duplicated and risk-adjusted before board review.', ref:'MDR-2026-0150', status:'Filed' },
    { id:'L03', ts:'2026-12-18 11:05', actor:'Marcus Chen', role:'Chief Financial Officer', action:'Released Stage 1 capital', detail:'$1.4B released for maintenance and automation wave 1; gate 1 conditions met.', ref:'MDR-2026-0142', status:'Effective' },
    { id:'L04', ts:'2026-12-22 16:20', actor:'Priya Raman', role:'Chief Operating Officer', action:'Certified AI inspection wave 1', detail:'Independent audit verified $44M annual run-rate EBITDA and −19.4% scrap.', ref:'MDR-2026-0117', status:'Verified' },
    { id:'L05', ts:'2026-12-29 08:30', actor:'HeartBeatAgents', role:'Signal engine', action:'Flagged Kestrel Semiconductor power incident', detail:'Thermal anomaly + portal outage detected 38 hours before formal supplier notice.', ref:'EVT-2026-0087', status:'Escalated' }
  ];

  D.riskTolerance = 55;

  /* Derived facility economics, normalized to reported totals. Done at load. */
  (function buildFacilityEconomics() {
    const divMap = Object.fromEntries(D.divisions.map(d => [d.id, d]));
    const byDiv = {};
    D.facilities.forEach(f => { (byDiv[f.div] = byDiv[f.div] || []).push(f); });
    Object.keys(byDiv).forEach(div => {
      const list = byDiv[div];
      const sumW = list.reduce((s, f) => s + f.w, 0);
      const rev = divMap[div].rev;
      list.forEach(f => {
        f.revenue = rev * f.w / sumW;
        f.capacity = f.revenue / f.util;
        f.ebitda = f.revenue * divMap[div].margin;
        f.projectedCapex = f.revenue * 0.085;
      });
    });
    const totalWfRaw = D.facilities.reduce((s, f) => s + f.wfRaw, 0);
    let running = 0;
    D.facilities.forEach((f, i) => {
      if (i === D.facilities.length - 1) f.workforce = 120000 - running;
      else { f.workforce = Math.round(f.wfRaw / totalWfRaw * 120000); running += f.workforce; }
      delete f.wfRaw;
    });
    D.divisions.forEach(d => {
      d.countries = new Set(D.facilities.filter(f => f.div === d.id).map(f => f.country)).size;
      d.workforce = D.facilities.filter(f => f.div === d.id).reduce((s, f) => s + f.workforce, 0);
      d.capacity = D.facilities.filter(f => f.div === d.id).reduce((s, f) => s + f.capacity, 0);
    });
  })();

  D.facilityMap = Object.fromEntries(D.facilities.map(f => [f.id, f]));
  D.supplierMap = Object.fromEntries(D.suppliers.map(s => [s.id, s]));
  D.marketMap = Object.fromEntries(D.markets.map(m => [m.id, m]));
  D.divisionMap = Object.fromEntries(D.divisions.map(d => [d.id, d]));
  D.projectMap = Object.fromEntries(D.projects.map(p => [p.id, p]));
  D.eventMap = Object.fromEntries(D.events.map(e => [e.id, e]));
  D.oppMap = Object.fromEntries(D.opportunities.map(o => [o.id, o]));

  window.D = D;
})();
