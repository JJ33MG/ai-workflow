# Qantas 72 (Airbus A330-303 VH-QPA, 7 October 2008, 154 km west of Learmonth, Western Australia)

Source: Australian Transport Safety Bureau (ATSB), Aviation Occurrence Investigation AO-2008-070 Final, "In-flight upset,
154 km west of Learmonth, WA, 7 October 2008, VH-QPA, Airbus A330-303" (published December 2011, 313 pages). Read for
this episode: the executive summary and part 1 (pp. 1-45 of the PDF: history of the flight, injuries, damage, crew,
aircraft systems). Copy used: https://asn.flightsafety.org/reports/2008/20081007_A333_VH-QPA.pdf (the ATSB site was
unreachable from here on 8 Dec 2026; same document). Times are UTC; local time = UTC + 8 (report note 1).

## Survival check (done first)
- No fatalities. Injury table 1.2: serious 12 (1 crew, 11 passengers), minor 107 (8 crew, 99 passengers),
  none/unknown 196. Total on board 315 = 303 passengers + 12 crew (3 flight crew, 9 cabin crew). [1.2]
- Exec summary: "At least 110 of the 303 passengers and nine of the 12 crew members were injured; 12 of the occupants
  were seriously injured and another 39 received hospital medical treatment."

## The flight [1.1]
- Departed Singapore 0132 UTC (0932 local), 7 Oct 2008, scheduled service to Perth. Captain pilot flying. [1.1.1]
- Cruise FL370 (37,000 ft) by 0201, autopilot 1 and autothrust, Mach 0.82. Fine and clear, no turbulence. [1.1.1]
- 0433 captain back from rest; 0439 first officer leaves for rest; second officer in the right seat. [1.1.1]
- 0440:26 ADIRU 1 starts providing incorrect data. 0440:28 autopilot disconnects (cavalry charge, AUTO FLT AP OFF);
  captain takes manual control. Within 5 s, caution messages with master caution chimes; brief stall and overspeed
  warnings, frequent, for the rest of the flight. [1.1.2]
- NAV IR 1 FAULT; captain's PFD airspeed and altitude fluctuating, the first officer's PFD and standby instruments
  not. Captain flies on standby instruments and FO's PFD. Autopilot 2 engaged 15 s, then disconnected by the crew
  (unreliable airspeed procedure). Altitude rose to 37,180 ft. [1.1.2, notes 7, 8]
- Captain asks second officer to call the first officer back. [1.1.2]
- 0442:27 (1242:27 local): while the SO is on the interphone, the aircraft abruptly pitches nose down. Maximum
  8.4 degrees nose down. "very abrupt, but smooth"; only in the pitching plane. [1.1.3]
- Captain applied back pressure on the sidestick at once; no response for about 2 s; then normal response. 150 ft
  lost in those 2 s; 690 ft over 23 s before returning to FL370. [1.1.3]
- Peak vertical acceleration −0.80 g (near the centre of gravity); rear of the cabin probably over −1.2 g. [1.1.3, note 11]
- Many occupants thrown around the cabin; damage to overhead fittings. Captain and SO wore seat belts. SO switched the
  seat-belt sign ON and at 0442:43 made a PA to return to seats and fasten seat belts immediately. [1.1.3, note 12]
- Position: over the Indian Ocean, 154 km (83 NM) west of Learmonth. [1.1.3, note 17]
- ECAM: NAV IR 1 FAULT (ATT HDG switch to CAPT ON 3), F/CTL PRIM 3 FAULT (PRIM 3 off, on), NAV IR 1 FAULT again,
  F/CTL PRIM 1 PITCH FAULT. [1.1.3]
- 0445:08 second pitch-down, max about 3.5 degrees nose down, less severe; no response for at least 2 s; 400 ft over
  15 s. [1.1.4]
- Then F/CTL ALTN LAW (PROT LOST); messages scrolling, NAV IR 1 FAULT recurring, NAV GPS FAULT; constant aural alerts
  they could not silence: "a significant source of distraction". [1.1.4]
- 0446:10 captain's PA: flight control problems, remain seated with seat belts fastened. [1.1.5]
- Autotrim not working; captain trimmed manually. 0447:25 autothrust disconnected; flown without autopilot or
  autothrust, on standby instruments, for the rest of the flight. [1.1.5]
- 0447:40 first officer back in the right seat. Decision: land as soon as possible; concern about further pitch-downs;
  Learmonth close and suitable. [1.1.5]
- 0449:05 PAN: "flight control computer problems", injuries, divert direct Learmonth. [1.1.5]
- 0454:25 MAYDAY after advice of several serious injuries. [1.1.5]
- 0456:05 SATPHONE to the operator's maintenance watch in Sydney; 0510: "ADIRU 1" appeared common to the faults. 0520
  PRIM 3 switched off at their suggestion: no effect on the messages. [1.1.6]
- GPS faults (no RNAV approach), pressurisation by hand (SO), autobrake fault (manual braking). [1.1.6]
- Descent in wide left orbits, below 330 kt, cautiously in case of another pitch-down; flight control check above
  10,000 ft; straight-in visual approach runway 36; landed at Learmonth 0532 (1332 local). [1.1.6]

## Crew [1.5]
- Captain 13,592 h total, 2,453 h on the A330. FO 11,650 h. SO 2,070 h. All appropriately qualified. The report
  names no one: the script names no one.

## Cause [executive summary]
- Combination of a design limitation in the flight control primary computer (FCPC) software of the A330/A340 and a
  failure mode of one of the three ADIRUs.
- FCPC: normally used the average of AOA 1 and AOA 2; if one deviated, it used a memorised value for 1.2 seconds. It
  could not correctly manage multiple spikes in AOA 1 or AOA 2 that were 1.2 seconds apart.
- ADIRU (LTN-101): intermittent spikes on air data (airspeed, AOA) sent as valid data without a fault message. Often
  the CPU module combined the value of one parameter with the label of another. Exact mechanism not determined;
  probably a rare trigger plus marginal susceptibility. A single event effect (high-energy atmospheric particle) could
  not be confirmed or ruled out; EMI, software bug, temperature and the naval communication station near Learmonth
  found unlikely.
- Only known case of the limitation affecting a flight path in over 28 million flight hours on A330/A340. Failure mode
  seen three times in over 128 million unit hours (12 Sep 2006 same ADIRU 4167 same aircraft; 27 Dec 2008 VH-QPG,
  ADIRU 4122).
- Crew responses "timely and appropriate".
- Seat belts: at least 60 passengers seated without belts fastened at the first pitch-down; injury rate and severity
  substantially greater for those not seated or not belted.

## What changed [executive summary]
- Airbus issued flight crew procedures for the failure mode; then redesigned the FCPC algorithms for AOA and other
  ADIRU parameters: "passengers, crew and operators can be confident that the same type of accident will not reoccur".
- ADIRU manufacturer (Northrop Grumman): modification to the BITE to improve detection.
- Reminder to keep seat belts fastened whenever seated.

## Avoided (not supported by what was read)
- Names of crew or passengers; descriptions of individual injuries; a cockpit voice quote (none read word for word);
  any claim that the Learmonth naval station caused it (the report found it unlikely).
