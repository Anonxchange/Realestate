export type LegalDocumentTypeId =
  | 'poa'
  | 'nda'
  | 'loi'
  | 'buyer_mandate'
  | 'pof_kyc'
  | 'escrow_instructions';

export interface AttachedLegalDocument {
  id: string;
  typeId: LegalDocumentTypeId;
  docNumber: string;
  title: string;
  subtitle: string;
  jurisdiction: string;
  effectiveDate: string;
  expirationDate: string;
  principalName: string;
  principalEmail: string;
  agentOrCounterparty: string;
  propertyReference: string;
  monetaryTerms: string;
  body: string;
  includeNotaryBlock: boolean;
  includeWitnessBlock: boolean;
}

export interface LegalDocumentTemplateDef {
  id: LegalDocumentTypeId;
  shortLabel: string;
  title: string;
  subtitle: string;
  codePrefix: string;
  defaultJurisdiction: string;
  includeNotaryBlock: boolean;
  includeWitnessBlock: boolean;
  buildBody: (ctx: {
    principalName: string;
    principalEmail: string;
    agentOrCounterparty: string;
    propertyReference: string;
    jurisdiction: string;
    effectiveDate: string;
    expirationDate: string;
    monetaryTerms: string;
  }) => string;
}

function formatIsoDate(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export function generateLegalDocNumber(prefix: string): string {
  const yr = new Date().getFullYear();
  const rnd = Math.floor(1000 + Math.random() * 9000);
  return `APE-${prefix}-${yr}-${rnd}`;
}

export const LEGAL_DOCUMENT_TEMPLATES: readonly LegalDocumentTemplateDef[] = [
  {
    id: 'poa',
    shortLabel: 'Power of Attorney (POA)',
    title: 'LIMITED POWER OF ATTORNEY (REAL ESTATE TRANSACTION)',
    subtitle: 'Special Authority for Luxury Property Acquisition, Execution & Closing',
    codePrefix: 'POA',
    defaultJurisdiction: 'State of New York, United States',
    includeNotaryBlock: true,
    includeWitnessBlock: true,
    buildBody: ({
      principalName,
      agentOrCounterparty,
      propertyReference,
      jurisdiction,
      effectiveDate,
      expirationDate,
      monetaryTerms,
    }) =>
      `KNOW ALL PERSONS BY THESE PRESENTS, that I, ${principalName || '[Principal Full Legal Name]'} ("Principal"), being of sound mind and legal age, hereby make, constitute, and appoint ${agentOrCounterparty || '[Attorney-in-Fact Full Legal Name / Law Firm]'} ("Agent" or "Attorney-in-Fact") as my true and lawful Attorney-in-Fact for the limited and specific real estate transaction described below.\n\n` +
      `1. SUBJECT PROPERTY\n` +
      `This Limited Power of Attorney applies exclusively to the real property commonly referenced as: ${propertyReference || '[Full Property Name & Street Address]'} (the "Property"), with an agreed transaction reference value of ${monetaryTerms || '[Purchase / Transaction Value]'}.\n\n` +
      `2. GRANT OF SPECIFIC REAL ESTATE AUTHORITY\n` +
      `My Agent is authorized, in my name, place, and stead, to execute, acknowledge, deliver, and accept all instruments strictly necessary to consummate the acquisition, sale, financing, or closing of the Property, including:\n` +
      `• Purchase and Sale Agreements, Letters of Intent, addenda, and closing disclosure statements;\n` +
      `• Deeds, transfer tax returns, title affidavits, FIRPTA/withholding certificates, and settlement statements (ALTA / HUD-1 / Completion Statements);\n` +
      `• Escrow instructions, earnest money deposit directives, and closing disbursements coordinated through designated escrow counsel and Aurelian Private Estates Advisory;\n` +
      `• Inspection waivers, title endorsements, municipal compliance certificates, and property possession documents.\n\n` +
      `3. LIMITATIONS & FIDUCIARY STANDARD\n` +
      `This instrument grants limited authority solely for the Property identified in Section 1. Agent shall act strictly in good faith, in accordance with Principal's written instructions, and shall have no authority to self-deal, gift assets, or encumber unrelated property.\n\n` +
      `4. EFFECTIVE DATE, EXPIRATION & REVOCATION\n` +
      `This Limited Power of Attorney becomes effective on ${effectiveDate} and shall automatically expire upon the earlier of (a) recordation of the final deed and settlement of closing proceeds, or (b) ${expirationDate}, unless earlier revoked in writing by Principal.\n\n` +
      `5. GOVERNING LAW & THIRD-PARTY RELIANCE\n` +
      `This instrument shall be governed by the laws of ${jurisdiction}. Any title company, escrow officer, financial institution, or counterparty relying in good faith upon a signed and notarized copy of this Limited Power of Attorney shall be fully protected without liability.`,
  },
  {
    id: 'nda',
    shortLabel: 'Off-Market NDA',
    title: 'MUTUAL NON-DISCLOSURE & CONFIDENTIALITY AGREEMENT',
    subtitle: 'Private Pocket Listing & Off-Market Dossier Protection',
    codePrefix: 'NDA',
    defaultJurisdiction: 'State of New York, United States / England & Wales',
    includeNotaryBlock: false,
    includeWitnessBlock: true,
    buildBody: ({
      principalName,
      agentOrCounterparty,
      propertyReference,
      jurisdiction,
      effectiveDate,
    }) =>
      `This Mutual Non-Disclosure & Confidentiality Agreement ("Agreement") is entered into as of ${effectiveDate} by and between Aurelian Private Estates Advisory ("Advisor"), representing the Property Owner, and ${principalName || '[Receiving Party / Family Office Name]'} ("Recipient"), represented by ${agentOrCounterparty || 'Aurelian Private Advisory Desk'}.\n\n` +
      `1. PURPOSE & SUBJECT ESTATE\n` +
      `Recipient has requested strictly confidential information regarding the off-market luxury estate referenced as ${propertyReference || '[Confidential Off-Market Residence]'} solely for evaluating a potential private acquisition or lease.\n\n` +
      `2. DEFINITION OF CONFIDENTIAL INFORMATION\n` +
      `Confidential Information includes the identity of the Seller, private pricing guidance, architectural floor plans, security schematics, financial statements, occupancy records, photography, and the existence of discussions.\n\n` +
      `3. STRICT NON-DISCLOSURE & NON-CIRCUMVENTION\n` +
      `Recipient agrees not to disclose Confidential Information to any third party other than Recipient's legal counsel, wealth advisors, or financing partners bound by equivalent confidentiality duties. Recipient shall not directly or indirectly contact the Seller, staff, or property management without Advisor's prior written consent.\n\n` +
      `4. TERM & GOVERNING LAW\n` +
      `The obligations under this Agreement shall remain in effect for twenty-four (24) months from ${effectiveDate} and shall be governed by the laws of ${jurisdiction}.`,
  },
  {
    id: 'loi',
    shortLabel: 'Letter of Intent (LOI)',
    title: 'NON-BINDING LETTER OF INTENT TO ACQUIRE',
    subtitle: 'Principal Acquisition Terms & Private Deal Room Submission',
    codePrefix: 'LOI',
    defaultJurisdiction: 'State of New York, United States',
    includeNotaryBlock: false,
    includeWitnessBlock: false,
    buildBody: ({
      principalName,
      agentOrCounterparty,
      propertyReference,
      jurisdiction,
      effectiveDate,
      expirationDate,
      monetaryTerms,
    }) =>
      `Date: ${effectiveDate}\n` +
      `Buyer / Acquiring Entity: ${principalName || '[Buyer / Trust / LLC Legal Name]'}\n` +
      `Representing Advisor / Counsel: ${agentOrCounterparty || 'Aurelian Private Advisory Desk'}\n` +
      `Subject Property: ${propertyReference || '[Property Name & Full Address]'}\n\n` +
      `1. PROPOSED PURCHASE PRICE & STRUCTURE\n` +
      `Buyer hereby expresses formal intent to acquire the Subject Property for a total purchase consideration of ${monetaryTerms || '[Proposed Offer Price, e.g. $12,500,000 USD]'}, payable via verified private bank wire at closing.\n\n` +
      `2. EARNEST MONEY DEPOSIT\n` +
      `Within three (3) business days following execution of the definitive Purchase and Sale Agreement ("PSA"), Buyer shall deposit ten percent (10%) of the Purchase Price into a segregated interest-bearing escrow account.\n\n` +
      `3. DUE DILIGENCE & TARGET CLOSING\n` +
      `Buyer requests a fourteen (14) calendar day confidential inspection, title, and survey diligence period following PSA execution, with target closing within thirty (30) to forty-five (45) days thereafter.\n\n` +
      `4. EXPIRATION & NON-BINDING NATURE\n` +
      `This Letter of Intent remains valid until 5:00 PM on ${expirationDate}. Except for confidentiality provisions, this Letter of Intent is non-binding and subject to execution of a definitive PSA governed by ${jurisdiction}.`,
  },
  {
    id: 'buyer_mandate',
    shortLabel: 'Buyer Mandate',
    title: 'EXCLUSIVE BUYER REPRESENTATION & ADVISORY MANDATE',
    subtitle: 'Private Acquisition Search, Negotiation & Closing Representation',
    codePrefix: 'MAN',
    defaultJurisdiction: 'State of New York, United States',
    includeNotaryBlock: false,
    includeWitnessBlock: false,
    buildBody: ({
      principalName,
      agentOrCounterparty,
      propertyReference,
      jurisdiction,
      effectiveDate,
      expirationDate,
      monetaryTerms,
    }) =>
      `This Exclusive Buyer Representation & Advisory Agreement ("Mandate") is made effective as of ${effectiveDate} between ${principalName || '[Client Full Legal Name]'} ("Client") and Aurelian Private Estates Advisory, acting through Senior Advisor ${agentOrCounterparty || 'Aurelian Private Advisory Desk'} ("Broker").\n\n` +
      `1. ACQUISITION SCOPE\n` +
      `Client retains Broker to identify, evaluate, tour, and negotiate the acquisition of luxury residential real estate matching Client's brief: ${propertyReference || '[Target Markets / Subject Residence]'}, with a target acquisition budget of ${monetaryTerms || '[Target Budget Range]'}.\n\n` +
      `2. FIDUCIARY & OFF-MARKET SERVICES\n` +
      `Broker shall provide confidential pocket-listing sourcing, comparative valuation modeling, private viewing coordination, offer structuring, and closing-milestone oversight alongside Client's legal and tax counsel.\n\n` +
      `3. TERM & COMPENSATION\n` +
      `This Mandate runs from ${effectiveDate} through ${expirationDate}. Brokerage compensation shall be paid in accordance with customary local market practice or as separately confirmed in writing prior to offer submission.\n\n` +
      `4. GOVERNING LAW\n` +
      `This Agreement is governed by the applicable brokerage regulations and laws of ${jurisdiction}.`,
  },
  {
    id: 'pof_kyc',
    shortLabel: 'POF & KYC Request',
    title: 'PROOF OF FUNDS & KYC / AML VERIFICATION ATTESTATION',
    subtitle: 'Private Banking Liquidity & Ultimate Beneficial Owner Compliance',
    codePrefix: 'KYC',
    defaultJurisdiction: 'United States / United Kingdom / Canada Compliance Standard',
    includeNotaryBlock: false,
    includeWitnessBlock: false,
    buildBody: ({
      principalName,
      agentOrCounterparty,
      propertyReference,
      effectiveDate,
      monetaryTerms,
    }) =>
      `Effective Date: ${effectiveDate}\n` +
      `Prospective Principal / Acquirer: ${principalName || '[Client / Family Office Name]'}\n` +
      `Subject Estate: ${propertyReference || '[Property Title & Address]'}\n` +
      `Verification Threshold: ${monetaryTerms || '[Liquid Funds / Financing Capacity]'}\n\n` +
      `1. PURPOSE OF VERIFICATION\n` +
      `To protect seller privacy and comply with international Anti-Money Laundering (AML) and Know Your Customer (KYC) standards prior to granting private estate access or submitting a formal offer, Aurelian Private Estates Advisory requires standard liquidity and identity verification.\n\n` +
      `2. REQUIRED DOCUMENTATION\n` +
      `Please provide either:\n` +
      `• A recent Private Bank Letter of Comfort or Proof of Liquid Funds dated within the last thirty (30) days confirming available funds equal to or exceeding the Verification Threshold; or\n` +
      `• A formal Private Wealth Mortgage Pre-Approval Letter paired with liquid down-payment verification; AND\n` +
      `• Government-issued photo identification and Ultimate Beneficial Owner (UBO) declaration if acquiring via an LLC, Trust, or Corporate Entity.\n\n` +
      `3. CONFIDENTIAL HANDLING\n` +
      `All submitted compliance materials are encrypted, reviewed exclusively by ${agentOrCounterparty || 'Aurelian Compliance & Senior Advisory'}, and never shared publicly.`,
  },
  {
    id: 'escrow_instructions',
    shortLabel: 'Escrow Authorization',
    title: 'ESCROW DEPOSIT & WIRE INSTRUCTION AUTHORIZATION',
    subtitle: 'Segregated Client Trust Deposit & Anti-Wire-Fraud Protocol',
    codePrefix: 'ESC',
    defaultJurisdiction: 'State of New York, United States',
    includeNotaryBlock: false,
    includeWitnessBlock: true,
    buildBody: ({
      principalName,
      agentOrCounterparty,
      propertyReference,
      jurisdiction,
      effectiveDate,
      monetaryTerms,
    }) =>
      `Effective Date: ${effectiveDate}\n` +
      `Depositor / Buyer: ${principalName || '[Buyer Full Legal Name]'}\n` +
      `Designated Escrow Holder / Solicitor: ${agentOrCounterparty || '[Title Company / Escrow Law Firm]'}\n` +
      `Subject Property: ${propertyReference || '[Property Name & Address]'}\n` +
      `Authorized Deposit Amount: ${monetaryTerms || '[Deposit Amount & Currency]'}\n\n` +
      `1. ESCROW DEPOSIT DIRECTIVE\n` +
      `Depositor hereby acknowledges and authorizes transmission of the earnest money / holding deposit in the amount stated above into the designated segregated Client Trust / Escrow Account managed by the Escrow Holder.\n\n` +
      `2. MANDATORY VOICE-CALLBACK ANTI-FRAUD PROTOCOL\n` +
      `SECURITY NOTICE: Aurelian Private Estates Advisory will NEVER alter wire routing details solely via email. Prior to initiating any wire transfer, Depositor MUST verify routing and account numbers verbally via a direct callback to the verified Escrow Holder telephone line.\n\n` +
      `3. DISBURSEMENT & CONTINGENCY TERMS\n` +
      `Funds shall remain strictly safeguarded in escrow and disbursed solely upon joint written settlement instructions executed by Buyer and Seller in accordance with the Purchase and Sale Agreement governed by ${jurisdiction}.`,
  },
] as const;

export function getLegalDocumentTemplate(
  id: LegalDocumentTypeId
): LegalDocumentTemplateDef {
  return (
    LEGAL_DOCUMENT_TEMPLATES.find((t) => t.id === id) ||
    LEGAL_DOCUMENT_TEMPLATES[0]
  );
}

export function createDocumentFromTemplate(
  typeId: LegalDocumentTypeId,
  seed: {
    principalName?: string;
    principalEmail?: string;
    propertyReference?: string;
    agentOrCounterparty?: string;
    monetaryTerms?: string;
  } = {}
): AttachedLegalDocument {
  const tpl = getLegalDocumentTemplate(typeId);
  const effectiveDate = formatIsoDate(0);
  const expirationDate = formatIsoDate(typeId === 'loi' ? 7 : 90);
  const principalName = (seed.principalName || '').trim();
  const principalEmail = (seed.principalEmail || '').trim();
  const propertyReference = (seed.propertyReference || '').trim();
  const agentOrCounterparty = (seed.agentOrCounterparty || '').trim();
  const monetaryTerms = (seed.monetaryTerms || '').trim();

  return {
    id: `doc-${typeId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    typeId,
    docNumber: generateLegalDocNumber(tpl.codePrefix),
    title: tpl.title,
    subtitle: tpl.subtitle,
    jurisdiction: tpl.defaultJurisdiction,
    effectiveDate,
    expirationDate,
    principalName,
    principalEmail,
    agentOrCounterparty,
    propertyReference,
    monetaryTerms,
    body: tpl.buildBody({
      principalName,
      principalEmail,
      agentOrCounterparty,
      propertyReference,
      jurisdiction: tpl.defaultJurisdiction,
      effectiveDate,
      expirationDate,
      monetaryTerms,
    }),
    includeNotaryBlock: tpl.includeNotaryBlock,
    includeWitnessBlock: tpl.includeWitnessBlock,
  };
}
