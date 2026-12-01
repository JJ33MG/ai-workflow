// Large European listed companies for the investment radar (Yahoo symbols), across sectors, defence included
// (Jarne, 1 Dec). Kept by hand: add or remove freely; the radar scans whatever is here.
export const EU_UNIVERSE: { symbol: string; name: string; sector: string }[] = [
  // defence and aerospace
  { symbol: "RHM.DE", name: "Rheinmetall", sector: "defensie" }, { symbol: "SAAB-B.ST", name: "Saab", sector: "defensie" },
  { symbol: "BA.L", name: "BAE Systems", sector: "defensie" }, { symbol: "LDO.MI", name: "Leonardo", sector: "defensie" },
  { symbol: "HO.PA", name: "Thales", sector: "defensie" }, { symbol: "KOG.OL", name: "Kongsberg Gruppen", sector: "defensie" },
  { symbol: "HAG.DE", name: "Hensoldt", sector: "defensie" }, { symbol: "R3NK.DE", name: "Renk", sector: "defensie" },
  { symbol: "AIR.PA", name: "Airbus", sector: "luchtvaart" }, { symbol: "SAF.PA", name: "Safran", sector: "luchtvaart" },
  { symbol: "RR.L", name: "Rolls-Royce", sector: "luchtvaart" }, { symbol: "MTX.DE", name: "MTU Aero Engines", sector: "luchtvaart" },
  // technology and semiconductors
  { symbol: "ASML.AS", name: "ASML", sector: "chips" }, { symbol: "ASM.AS", name: "ASM International", sector: "chips" },
  { symbol: "BESI.AS", name: "BE Semiconductor", sector: "chips" }, { symbol: "IFX.DE", name: "Infineon", sector: "chips" },
  { symbol: "STMMI.MI", name: "STMicroelectronics", sector: "chips" }, { symbol: "SAP.DE", name: "SAP", sector: "software" },
  { symbol: "ADYEN.AS", name: "Adyen", sector: "betalingen" }, { symbol: "PRX.AS", name: "Prosus", sector: "internet" },
  { symbol: "NOKIA.HE", name: "Nokia", sector: "telecom" }, { symbol: "ERIC-B.ST", name: "Ericsson", sector: "telecom" },
  // industry, energy transition and grid
  { symbol: "SIE.DE", name: "Siemens", sector: "industrie" }, { symbol: "ENR.DE", name: "Siemens Energy", sector: "energie" },
  { symbol: "SU.PA", name: "Schneider Electric", sector: "elektrificatie" }, { symbol: "ABBN.SW", name: "ABB", sector: "elektrificatie" },
  { symbol: "PRY.MI", name: "Prysmian", sector: "stroomnet" }, { symbol: "VWS.CO", name: "Vestas", sector: "energie" },
  { symbol: "ORSTED.CO", name: "Ørsted", sector: "energie" }, { symbol: "IBE.MC", name: "Iberdrola", sector: "energie" },
  { symbol: "ENEL.MI", name: "Enel", sector: "energie" }, { symbol: "NG.L", name: "National Grid", sector: "stroomnet" },
  { symbol: "AI.PA", name: "Air Liquide", sector: "industrie" }, { symbol: "DG.PA", name: "Vinci", sector: "bouw" },
  { symbol: "ATCO-A.ST", name: "Atlas Copco", sector: "industrie" }, { symbol: "VOLV-B.ST", name: "Volvo", sector: "industrie" },
  { symbol: "DSV.CO", name: "DSV", sector: "logistiek" }, { symbol: "SIKA.SW", name: "Sika", sector: "bouw" },
  { symbol: "SHEL.L", name: "Shell", sector: "olie en gas" }, { symbol: "TTE.PA", name: "TotalEnergies", sector: "olie en gas" },
  { symbol: "BP.L", name: "BP", sector: "olie en gas" }, { symbol: "RIO.L", name: "Rio Tinto", sector: "grondstoffen" },
  { symbol: "BAS.DE", name: "BASF", sector: "chemie" },
  // health
  { symbol: "NOVO-B.CO", name: "Novo Nordisk", sector: "gezondheid" }, { symbol: "AZN.L", name: "AstraZeneca", sector: "gezondheid" },
  { symbol: "NOVN.SW", name: "Novartis", sector: "gezondheid" }, { symbol: "ROG.SW", name: "Roche", sector: "gezondheid" },
  { symbol: "GSK.L", name: "GSK", sector: "gezondheid" }, { symbol: "LONN.SW", name: "Lonza", sector: "gezondheid" },
  { symbol: "ARGX.BR", name: "argenx", sector: "gezondheid" }, { symbol: "UCB.BR", name: "UCB", sector: "gezondheid" },
  // consumer and luxury
  { symbol: "MC.PA", name: "LVMH", sector: "luxe" }, { symbol: "RMS.PA", name: "Hermès", sector: "luxe" },
  { symbol: "CFR.SW", name: "Richemont", sector: "luxe" }, { symbol: "RACE.MI", name: "Ferrari", sector: "luxe" },
  { symbol: "OR.PA", name: "L'Oréal", sector: "consument" }, { symbol: "NESN.SW", name: "Nestlé", sector: "consument" },
  { symbol: "ULVR.L", name: "Unilever", sector: "consument" }, { symbol: "ABI.BR", name: "AB InBev", sector: "consument" },
  { symbol: "DGE.L", name: "Diageo", sector: "consument" }, { symbol: "ITX.MC", name: "Inditex", sector: "consument" },
  { symbol: "ADS.DE", name: "adidas", sector: "consument" }, { symbol: "MBG.DE", name: "Mercedes-Benz", sector: "auto" },
  { symbol: "BMW.DE", name: "BMW", sector: "auto" }, { symbol: "VOW3.DE", name: "Volkswagen", sector: "auto" },
  // finance
  { symbol: "ALV.DE", name: "Allianz", sector: "verzekering" }, { symbol: "MUV2.DE", name: "Munich Re", sector: "verzekering" },
  { symbol: "ZURN.SW", name: "Zurich Insurance", sector: "verzekering" }, { symbol: "CS.PA", name: "AXA", sector: "verzekering" },
  { symbol: "INGA.AS", name: "ING", sector: "bank" }, { symbol: "KBC.BR", name: "KBC", sector: "bank" },
  { symbol: "BNP.PA", name: "BNP Paribas", sector: "bank" }, { symbol: "SAN.MC", name: "Banco Santander", sector: "bank" },
  { symbol: "UBSG.SW", name: "UBS", sector: "bank" }, { symbol: "HSBA.L", name: "HSBC", sector: "bank" },
  { symbol: "DB1.DE", name: "Deutsche Börse", sector: "beurs" }, { symbol: "LSEG.L", name: "London Stock Exchange Group", sector: "beurs" },
  { symbol: "INVE-B.ST", name: "Investor AB", sector: "holding" }, { symbol: "REL.L", name: "RELX", sector: "data" },
  { symbol: "DTE.DE", name: "Deutsche Telekom", sector: "telecom" },
];
