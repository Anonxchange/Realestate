export type LegalDocumentTypeId =
  | 'nda'
  | 'loi'
  | 'buyer_mandate'
  | 'pof_kyc'
  | 'closing_coordination'
  | 'poa';

export type LegalLetterheadMode =
  | 'brokerage'
  | 'neutral'
  | 'legal_counsel'
  | 'third_party';

export type LegalDocumentCategory =
  | 'Aurelian Brokerage'
  | 'Unbranded Draft for Counsel';

export interface ThirdPartyDocumentRequestDef {
  id: string;
  label: string;
  issuedBy: string;
  dealRoomCategory:
    | 'Contract & Agreement'
    | 'Proof of Funds / KYC'
    | 'Title & Inspection'
    | 'Closing & Settlement';
  subject: string;
  defaultMessage: string;
}

export const THIRD_PARTY_DOCUMENT_REQUESTS: readonly ThirdPartyDocumentRequestDef[] =
  [
    {
      id: 'mortgage_preapproval',
      label: 'Mortgage Pre-Approval / Commitment PDF',
      issuedBy: 'Bank or Licensed Mortgage Lender',
      dealRoomCategory: 'Proof of Funds / KYC',
      subject: 'Action Required: Upload Official Mortgage Pre-Approval / Commitment',
      defaultMessage:
        'To advance your acquisition file, please upload the official Mortgage Pre-Approval or Commitment Letter issued directly by your bank or licensed mortgage lender into your Private Deal Room (PDF format).',
    },
    {
      id: 'mortgage_closing_disclosure',
      label: 'Mortgage Loan & Closing Disclosure PDF',
      issuedBy: 'Mortgage Lender / Underwriting Desk',
      dealRoomCategory: 'Closing & Settlement',
      subject: 'Action Required: Upload Lender Closing Disclosure / Loan Package',
      defaultMessage:
        'Please upload the final Closing Disclosure or mortgage funding confirmation issued by your lender so we can coordinate closing milestones with your legal counsel and escrow officer.',
    },
    {
      id: 'lawyer_notarized_poa',
      label: 'Executed & Notarized Power of Attorney (POA)',
      issuedBy: 'Independent Real Estate Attorney & Notary',
      dealRoomCategory: 'Contract & Agreement',
      subject: 'Action Required: Upload Attorney-Drafted & Notarized POA',
      defaultMessage:
        'If an Attorney-in-Fact will sign closing instruments on your behalf, please have your independent real estate lawyer prepare and notarize the Power of Attorney and upload the executed PDF to your Private Deal Room.',
    },
    {
      id: 'lawyer_title_opinion',
      label: 'Attorney Representation & Title Review PDF',
      issuedBy: 'Independent Law Firm / Closing Solicitor',
      dealRoomCategory: 'Title & Inspection',
      subject: 'Action Required: Upload Closing Counsel / Title Commitment PDF',
      defaultMessage:
        'Please upload your retained closing attorney contact confirmation, title commitment, or legal review memo issued by your law firm into your Private Deal Room.',
    },
    {
      id: 'escrow_wire_instructions',
      label: 'Official Escrow & Wire Instructions PDF',
      issuedBy: 'Licensed Title / Escrow Company',
      dealRoomCategory: 'Closing & Settlement',
      subject: 'Action Required: Upload Official Escrow Instructions (Voice-Verified)',
      defaultMessage:
        'Please upload the official escrow deposit receipt or instructions issued directly by the licensed Title / Escrow Company. Security reminder: always verify wire routing numbers verbally via direct phone callback with the escrow officer before sending funds.',
    },
  ] as const;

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
  letterheadMode: LegalLetterheadMode;
  issuerName: string;
  issuerSubtitle: string;
  issuerLicense: string;
  issuerLogoUrl: string;
}

export interface LegalDocumentTemplateDef {
  id: LegalDocumentTypeId;
  category: LegalDocumentCategory;
  shortLabel: string;
  title: string;
  subtitle: string;
  codePrefix: string;
  defaultJurisdiction: string;
  defaultLetterheadMode: 'brokerage' | 'neutral';
  defaultIssuerName: string;
  defaultIssuerSubtitle: string;
  defaultIssuerLicense: string;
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
    issuerName: string;
    issuerLicense: string;
  }) => string;
}

function formatIsoDate(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export function generateLegalDocNumber(
  prefix: string,
  letterheadMode: LegalLetterheadMode = 'brokerage'
): string {
  const yr = new Date().getFullYear();
  const rnd = Math.floor(1000 + Math.random() * 9000);
  const orgPrefix = letterheadMode === 'brokerage' ? 'APE' : 'DRAFT';
  return `${orgPrefix}-${prefix}-${yr}-${rnd}`;
}

export const LEGAL_DOCUMENT_TEMPLATES: readonly LegalDocumentTemplateDef[] = [
  {
    id: 'nda',
    category: 'Aurelian Brokerage',
    shortLabel: 'Off-Market NDA',
    title: 'MUTUAL NON-DISCLOSURE & CONFIDENTIALITY AGREEMENT',
    subtitle: 'Private Pocket Listing & Off-Market Dossier Protection',
    codePrefix: 'NDA',
    defaultJurisdiction: 'State of New York, United States / England & Wales',
    defaultLetterheadMode: 'brokerage',
    defaultIssuerName: 'Aurelian Private Estates',
    defaultIssuerSubtitle:
      'Private Real Estate Advisory & Transaction Desk · US · UK · Canada',
    defaultIssuerLicense: 'Licensed Luxury Brokerage Advisory',
    includeNotaryBlock: false,
    includeWitnessBlock: true,
    buildBody: ({
      principalName,
      agentOrCounterparty,
      propertyReference,
      jurisdiction,
      effectiveDate,
    }) =>
      `This Mutual Non-Disclosure & Confidentiality Agreement ("Agreement") is entered into as of ${effectiveDate} by and between Aurelian Private Estates Advisory ("Advisor"), representing the Property Owner, and ${principalName || '[Receiving Party / Family Office Name]'} ("Recipient"), coordinated through ${agentOrCounterparty || 'Aurelian Private Advisory Desk'}.\n\n` +
      `1. PURPOSE & SUBJECT ESTATE\n` +
      `Recipient has requested strictly confidential information regarding the off-market luxury estate referenced as ${propertyReference || '[Confidential Off-Market Residence]'} solely for evaluating a potential private acquisition or lease.\n\n` +
      `2. DEFINITION OF CONFIDENTIAL INFORMATION\n` +
      `Confidential Information includes the identity of the Seller, private pricing guidance, architectural floor plans, security schematics, financial statements, occupancy records, photography, and the existence of discussions.\n\n` +
      `3. STRICT NON-DISCLOSURE & NON-CIRCUMVENTION\n` +
      `Recipient agrees not to disclose Confidential Information to any third party other than Recipient's independent legal counsel, wealth advisors, or licensed mortgage lenders bound by equivalent confidentiality duties. Recipient shall not directly or indirectly contact the Seller, staff, or property management without Advisor's prior written consent.\n\n` +
      `4. TERM & GOVERNING LAW\n` +
      `The obligations under this Agreement shall remain in effect for twenty-four (24) months from ${effectiveDate} and shall be governed by the laws of ${jurisdiction}.`,
  },
  {
    id: 'loi',
    category: 'Aurelian Brokerage',
    shortLabel: 'Letter of Intent (LOI)',
    title: 'NON-BINDING LETTER OF INTENT TO ACQUIRE',
    subtitle: 'Principal Acquisition Terms & Private Deal Room Submission',
    codePrefix: 'LOI',
    defaultJurisdiction: 'State of New York, United States',
    defaultLetterheadMode: 'brokerage',
    defaultIssuerName: 'Aurelian Private Estates',
    defaultIssuerSubtitle:
      'Private Real Estate Advisory & Transaction Desk · US · UK · Canada',
    defaultIssuerLicense: 'Licensed Luxury Brokerage Advisory',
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
      `Representing Brokerage Advisor: ${agentOrCounterparty || 'Aurelian Private Advisory Desk'}\n` +
      `Subject Property: ${propertyReference || '[Property Name & Full Address]'}\n\n` +
      `1. PROPOSED PURCHASE PRICE & FINANCING STRUCTURE\n` +
      `Buyer hereby expresses formal intent to acquire the Subject Property for a total purchase consideration of ${monetaryTerms || '[Proposed Offer Price, e.g. $12,500,000 USD]'}, payable via verified private bank wire and/or licensed institutional mortgage financing at closing.\n\n` +
      `2. EARNEST MONEY DEPOSIT\n` +
      `Within three (3) business days following execution of the definitive Purchase and Sale Agreement ("PSA") drafted by independent legal counsel, Buyer shall deposit ten percent (10%) of the Purchase Price into a segregated escrow account held by a licensed title/escrow company or closing solicitor.\n\n` +
      `3. DUE DILIGENCE & TARGET CLOSING\n` +
      `Buyer requests a fourteen (14) calendar day confidential inspection, appraisal, mortgage underwriting, and title diligence period following PSA execution, with target closing within thirty (30) to forty-five (45) days thereafter.\n\n` +
      `4. EXPIRATION & NON-BINDING NATURE\n` +
      `This Letter of Intent remains valid until 5:00 PM on ${expirationDate}. Except for confidentiality provisions, this Letter of Intent is non-binding and subject to execution of a definitive PSA reviewed by independent legal counsel and governed by ${jurisdiction}.`,
  },
  {
    id: 'buyer_mandate',
    category: 'Aurelian Brokerage',
    shortLabel: 'Buyer Mandate',
    title: 'EXCLUSIVE BUYER REPRESENTATION & ADVISORY MANDATE',
    subtitle: 'Private Acquisition Search, Negotiation & Closing Representation',
    codePrefix: 'MAN',
    defaultJurisdiction: 'State of New York, United States',
    defaultLetterheadMode: 'brokerage',
    defaultIssuerName: 'Aurelian Private Estates',
    defaultIssuerSubtitle:
      'Private Real Estate Advisory & Transaction Desk · US · UK · Canada',
    defaultIssuerLicense: 'Licensed Luxury Brokerage Advisory',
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
      `2. FIDUCIARY & COORDINATION SERVICES\n` +
      `Broker shall provide confidential pocket-listing sourcing, comparative valuation modeling, private viewing coordination, offer structuring, and Deal Room coordination alongside Client's independent real estate attorney, mortgage lender, and escrow officer.\n\n` +
      `3. SCOPE LIMITATION (NO LEGAL OR LENDING ADVICE)\n` +
      `Client acknowledges that Broker provides licensed real estate brokerage services only and does not provide legal advice, tax advice, or mortgage underwriting. Legal contracts, Powers of Attorney, mortgage commitments, and escrow wire instructions must be issued directly by Client's licensed attorney, bank, or title company.\n\n` +
      `4. TERM & GOVERNING LAW\n` +
      `This Mandate runs from ${effectiveDate} through ${expirationDate} and is governed by the applicable brokerage regulations and laws of ${jurisdiction}.`,
  },
  {
    id: 'pof_kyc',
    category: 'Aurelian Brokerage',
    shortLabel: 'POF & KYC Request',
    title: 'PROOF OF FUNDS & KYC / AML VERIFICATION ATTESTATION',
    subtitle: 'Private Banking Liquidity, Mortgage Pre-Approval & UBO Compliance',
    codePrefix: 'KYC',
    defaultJurisdiction: 'United States / United Kingdom / Canada Compliance Standard',
    defaultLetterheadMode: 'brokerage',
    defaultIssuerName: 'Aurelian Private Estates',
    defaultIssuerSubtitle:
      'Private Real Estate Advisory & Compliance Desk · US · UK · Canada',
    defaultIssuerLicense: 'AML / KYC Client Onboarding Protocol',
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
      `2. OFFICIAL THIRD-PARTY DOCUMENTATION TO UPLOAD IN DEAL ROOM\n` +
      `Please upload original PDF documentation directly into your encrypted Aurelian Private Deal Room:\n` +
      `• A recent Private Bank Letter of Comfort or Proof of Liquid Funds dated within the last thirty (30) days issued by your financial institution; OR\n` +
      `• An official Mortgage Pre-Approval / Commitment Letter issued directly by your licensed bank or mortgage lender, paired with down-payment liquidity verification; AND\n` +
      `• Government-issued photo identification and Ultimate Beneficial Owner (UBO) declaration if acquiring via an LLC, Trust, or Corporate Entity.\n\n` +
      `3. CONFIDENTIAL HANDLING\n` +
      `All submitted compliance materials are stored in your private Deal Room, reviewed exclusively by ${agentOrCounterparty || 'Aurelian Compliance & Senior Advisory'}, and never shared publicly.`,
  },
  {
    id: 'closing_coordination',
    category: 'Aurelian Brokerage',
    shortLabel: 'Closing & 3rd-Party Checklist',
    title: 'TRANSACTION CLOSING & THIRD-PARTY COORDINATION MEMO',
    subtitle: 'Brokerage Milestone Schedule for Counsel, Mortgage Lender & Escrow',
    codePrefix: 'CLS',
    defaultJurisdiction: 'State of New York, United States',
    defaultLetterheadMode: 'brokerage',
    defaultIssuerName: 'Aurelian Private Estates',
    defaultIssuerSubtitle:
      'Private Real Estate Advisory & Transaction Desk · US · UK · Canada',
    defaultIssuerLicense: 'Brokerage Transaction Coordination',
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
      `Client / Principal: ${principalName || '[Buyer / Seller Full Legal Name]'}\n` +
      `Coordinating Advisor: ${agentOrCounterparty || 'Aurelian Private Advisory Desk'}\n` +
      `Subject Property: ${propertyReference || '[Property Name & Full Address]'}\n` +
      `Transaction Reference Value: ${monetaryTerms || '[Contract Price / Loan Structure]'}\n` +
      `Target Closing Date: ${expirationDate}\n\n` +
      `1. INDEPENDENT THIRD-PARTY DOCUMENTS REQUIRED IN DEAL ROOM\n` +
      `To ensure an on-time closing under ${jurisdiction}, please have each licensed third party provide their official PDF document for upload to your Aurelian Private Deal Room:\n` +
      `• Licensed Mortgage Lender / Bank: Official Mortgage Pre-Approval, Commitment Letter, Appraisal Clearance, and final Closing Disclosure;\n` +
      `• Independent Real Estate Attorney / Solicitor: Executed Purchase & Sale Agreement (PSA), Title Review, and (if applicable) Attorney-Drafted & Notarized Power of Attorney;\n` +
      `• Licensed Title / Escrow Company: Official Escrow Deposit Receipt, Title Insurance Commitment, and Voice-Verified Wire Instructions.\n\n` +
      `2. MANDATORY WIRE-FRAUD SECURITY PROTOCOL\n` +
      `Aurelian Private Estates Advisory never issues or alters escrow wire instructions via email. Always verify routing and account numbers directly by telephone with your licensed Escrow Officer or Closing Solicitor before initiating any wire.`,
  },
  {
    id: 'poa',
    category: 'Unbranded Draft for Counsel',
    shortLabel: 'POA Coordination Draft (Unbranded)',
    title: 'LIMITED POWER OF ATTORNEY — COORDINATION DRAFT FOR COUNSEL',
    subtitle: 'Unbranded Statutory Reference Draft · Must Be Finalized & Notarized by Legal Counsel',
    codePrefix: 'POA',
    defaultJurisdiction: 'State of New York, United States',
    defaultLetterheadMode: 'neutral',
    defaultIssuerName: 'UNBRANDED COORDINATION DRAFT',
    defaultIssuerSubtitle:
      'For Independent Legal Counsel Review & Statutory Notarization Only',
    defaultIssuerLicense: 'Not Legal Advice · No Brokerage Endorsement',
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
      `NOTICE: THIS IS AN UNBRANDED COORDINATION DRAFT PREPARED FOR REVIEW, MODIFICATION, AND STATUTORY EXECUTION WITH QUALIFIED LOCAL LEGAL COUNSEL AND A LICENSED NOTARY PUBLIC.\n\n` +
      `KNOW ALL PERSONS BY THESE PRESENTS, that I, ${principalName || '[Principal Full Legal Name]'} ("Principal"), being of sound mind and legal age, hereby make, constitute, and appoint ${agentOrCounterparty || '[Attorney-in-Fact Full Legal Name / Law Firm]'} ("Agent" or "Attorney-in-Fact") as my true and lawful Attorney-in-Fact for the limited and specific real estate transaction described below.\n\n` +
      `1. SUBJECT PROPERTY\n` +
      `This Limited Power of Attorney applies exclusively to the real property commonly referenced as: ${propertyReference || '[Full Property Name & Street Address]'} (the "Property"), with an agreed transaction reference value of ${monetaryTerms || '[Purchase / Transaction Value]'}.\n\n` +
      `2. GRANT OF SPECIFIC REAL ESTATE AUTHORITY\n` +
      `My Agent is authorized, in my name, place, and stead, to execute, acknowledge, deliver, and accept instruments strictly necessary to consummate the acquisition, sale, mortgage financing, or closing of the Property, including Purchase and Sale Agreements, Deeds, mortgage security instruments, settlement statements (ALTA / HUD-1), and escrow directives approved by independent closing counsel.\n\n` +
      `3. LIMITATIONS & EXPIRATION\n` +
      `This instrument grants limited authority solely for the Property identified in Section 1, becomes effective on ${effectiveDate}, and expires upon the earlier of final deed recordation or ${expirationDate}, unless earlier revoked in writing.\n\n` +
      `4. GOVERNING LAW & NOTARIZATION\n` +
      `This instrument shall be governed by the laws of ${jurisdiction} and must be executed before a commissioned Notary Public and required witnesses to be accepted by title companies, mortgage lenders, and land registries.`,
  },
] as const;

export function getLegalDocumentTemplate(
  id: LegalDocumentTypeId | string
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
  const agentOrCounterparty =
    tpl.defaultLetterheadMode === 'brokerage'
      ? (seed.agentOrCounterparty || '').trim()
      : '';
  const monetaryTerms = (seed.monetaryTerms || '').trim();

  return {
    id: `doc-${typeId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    typeId,
    docNumber: generateLegalDocNumber(tpl.codePrefix, tpl.defaultLetterheadMode),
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
      issuerName: tpl.defaultIssuerName,
      issuerLicense: tpl.defaultIssuerLicense,
    }),
    includeNotaryBlock: tpl.includeNotaryBlock,
    includeWitnessBlock: tpl.includeWitnessBlock,
    letterheadMode: tpl.defaultLetterheadMode,
    issuerName: tpl.defaultIssuerName,
    issuerSubtitle: tpl.defaultIssuerSubtitle,
    issuerLicense: tpl.defaultIssuerLicense,
    issuerLogoUrl: '',
  };
}
