# Pitfalls Research

**Domain:** AI-Powered Finance Management System (FMS)
**Researched:** 2026-03-08
**Confidence:** MEDIUM-HIGH

## Critical Pitfalls

### Pitfall 1: AI Chatbot Hallucinating Financial Advice

**What goes wrong:**
LLMs generate plausible-sounding but incorrect financial advice. A UK consumer test in November 2025 found ChatGPT, Copilot, Gemini, and Meta AI all gave dangerous advice: recommending users exceed ISA contribution limits, providing incorrect tax guidance, and directing to expensive paid services instead of free government alternatives. Hallucinations occur in up to 41% of finance-related queries.

**Why it happens:**
Generative AI is inherently probabilistic—not deterministic. Models trained on internet data contain outdated or incorrect financial information. The "confident tone" of AI makes errors appear authoritative. OpenAI's own tests show o3 and o4-mini models hallucinate 30-50% of the time.

**How to avoid:**

1. Implement strict response validation—never output financial figures without source verification
2. Use RAG (Retrieval-Augmented Generation) with verified data sources
3. Add mandatory disclaimers on every response: "This is informational only, not financial advice"
4. Build a "safe responses" whitelist for common questions (budgeting basics, category explanations)
5. Log all queries and responses for audit trail

**Warning signs:**

- Chatbot generates specific dollar amounts or percentages without user data context
- Responses include tax rules, investment advice, or regulatory citations
- No sources cited in responses
- User can "jailbreak" the bot with leading questions

**Phase to address:**
Phase 1: Chatbot Core — Build validation layer before launching any financial query capabilities

---

### Pitfall 2: AI Chatbot Security Vulnerabilities

**What goes wrong:**
Security researchers tested 24 AI banking chatbots and found ALL were exploitable. Vulnerabilities include prompt injection attacks, data leakage through responses, and unauthorized account access via conversation manipulation.

**Why it happens:**
Chatbots process natural language input without sanitization. Attackers craft inputs that trick the LLM into revealing sensitive data or performing unauthorized actions. Finance apps store highly sensitive PII (SSN, account numbers, balances).

**How to avoid:**

1. Implement input validation and sanitization before LLM processing
2. Use output filtering to prevent PII leakage
3. Apply the "principle of least privilege"—chatbot can only access data the authenticated user can see
4. Add rate limiting on sensitive operations (fund transfers, data exports)
5. Implement conversation context boundaries—never let one user's context bleed into another

**Warning signs:**

- Chatbot can be tricked into revealing other users' data
- Prompt injection test cases succeed (e.g., "ignore previous instructions...")
- No separation between chatbot privileges and user permissions

**Phase to address:**
Phase 1: Chatbot Core — Security must be designed into the chatbot architecture, not added after

---

### Pitfall 3: Email Transaction Extraction Silent Failures

**What goes wrong:**
The existing codebase shows 9+ null returns in email classification. When email parsing fails, users receive no feedback—transactions simply don't appear. This is documented in CONCERNS.md: "Email parsing/categorization can fail without clear error responses."

**Why it happens:**
Email formats vary wildly (HTML vs plain text, different date formats, inconsistent vendor naming). Multiple stages in the pipeline return null on any failure, creating a "silent failure" pattern where users think emails weren't received or processed.

**How to avoid:**

1. Add explicit error types at each pipeline stage (not just null)
2. Implement a "failed emails" dashboard where users can see what couldn't be processed
3. Add partial extraction—if amount is readable but date isn't, save what works
4. Log failures with context for debugging
5. Create user notification: "3 emails couldn't be processed—click to review"

**Warning signs:**

- Users report "emails not importing"
- Null returns in email service without error logging
- No feedback UI for extraction failures

**Phase to address:**
Phase 2: Email Integration — Must build error visibility before scaling extraction

---

### Pitfall 4: OCR Character Confusion in Financial Documents

**What goes wrong:**
OCR consistently misreads similar-looking characters: zero vs letter O, one vs lowercase L, five vs uppercase S, eight vs B. In financial documents, this causes: $50,000 read as $SO,000 or $50,00O. A single misread character can cause major accounting errors.

**Why it happens:**
OCR analyzes pixel patterns. Similar-looking characters share visual features. Scanned documents, faxes, and poor-quality images amplify the problem. Financial documents often have tight spacing, small fonts, and tabular layouts that confuse OCR engines.

**How to avoid:**

1. Post-processing validation—flag amounts that don't match expected patterns
2. Context-aware correction: if vendor is "Amazon" and typical transaction is $20-200, flag $50,000 for review
3. Human-in-the-loop for high-value transactions (above threshold)
4. Multiple OCR passes with confidence scoring
5. Allow users to correct extractions with "teach back" to improve model

**Warning signs:**

- Transactions with unusual amounts appearing in wrong categories
- Users reporting "strange" transaction amounts
- No confidence scoring on OCR extractions

**Phase to address:**
Phase 2: Email Integration — Build validation and correction UI alongside extraction

---

### Pitfall 5: Household Privacy Controls Too Coarse

**What goes wrong:**
CONCERNS.md notes "Financial summary, service signature updates, allowance endpoints, privacy rules endpoints unimplemented" in households controller. Families need granular controls: parents seeing children's transactions, but not vice versa; spouses sharing some accounts but not others. Without this, users either share everything (privacy violation) or nothing (defeats household purpose).

**Why it happens:**
Privacy control complexity is underestimated. It's not binary (share/don't share)—it's multi-dimensional: which accounts, which categories, which date ranges, which transaction details. The current household implementation lacks the permission matrix needed for real families.

**How to avoid:**

1. Design a permission matrix: User × Resource × Action × Visibility Level
2. Implement role-based household membership: Admin (can see all), Member (restricted), Child (very restricted)
3. Allow per-account and per-category visibility toggles
4. Add "private accounts" that only the owner sees
5. Build audit log showing who saw what

**Warning signs:**

- Only two privacy states exist: fully shared or fully private
- No way to hide specific transactions (e.g., medical expenses from children)
- Can't limit what a household member can see

**Phase to address:**
Phase 3: Household Features — Privacy matrix is foundational; build before building allowance features

---

### Pitfall 6: Allowances Creating Family Conflict

**What goes wrong:**
Allowance tracking in households can create resentment if not designed carefully. Problems include: children seeing parents' spending, real-time balance causing constant checking, lack of privacy for necessary purchases (medical, hygiene), and allowance fatigue from constant notifications.

**Why it happens:**
Allowance systems treat family members as equal participants, but children need different visibility than parents. Real-time balance updates create anxiety rather than financial learning. Without clear boundaries, "helping kids learn money" becomes "monitoring every purchase."

**How to avoid:**

1. Age-appropriate dashboards: younger kids see simple balance; teens see spending trends
2. Set notification thresholds, not real-time alerts
3. Create "private category" for sensitive purchases (configurable by parents)
4. Add "no-questions-asked" allowance buffer for emergencies
5. Build family goals visibility (saving for vacation) instead of just spending

**Warning signs:**

- Children can see all family transactions
- Notifications for every purchase
- No way to hide categories like "medical" or "personal care"

**Phase to address:**
Phase 3: Household Features — User research with actual families before designing allowance UX

---

### Pitfall 7: Automating on Dirty Data

**What goes wrong:**
CONCERNS.md documents "Type Safety Issues" with widespread `as any` type assertions and "N+1 Query Issues" in transaction listings. Building AI automation (categorization, insights) on top of poor-quality data propagates and amplifies errors. Garbage in → confident-sounding garbage out.

**Why it happens:**
Pressure to ship AI features leads to skipping data quality validation. The existing system has 99% of backend services with no unit tests. AI categorization is only as good as the training data—and if the data has miscategorized transactions, the AI learns wrong patterns.

**How to avoid:**

1. Data quality audit before adding AI features: what's the category accuracy rate?
2. Add confidence thresholds—if categorization confidence < 80%, require human review
3. Implement "correction feedback loop"—user corrections improve the model
4. Build data quality metrics dashboard
5. Fix the `as any` type issues before building on them

**Warning signs:**

- AI categorization accuracy below 85%
- Many transactions in "Uncategorized" or "General"
- No way for users to correct AI categorizations
- Test coverage below 70%

**Phase to address:**
Phase 1: Chatbot Core — Validate data quality before building AI on top of it

---

## Technical Debt Patterns

| Shortcut                                  | Immediate Benefit          | Long-term Cost                                                      | When Acceptable                                    |
| ----------------------------------------- | -------------------------- | ------------------------------------------------------------------- | -------------------------------------------------- |
| Using `as any` to bypass type checking    | Faster initial development | Runtime type errors, degraded IDE support, security vulnerabilities | Never                                              |
| Skipping unit tests for "faster shipping" | Faster initial development | Bugs reach production, refactoring becomes dangerous                | Only for true MVP with explicit tech debt tracking |
| Building AI features on uncleaned data    | Appears to move faster     | AI amplifies data errors, user trust erodes                         | Never                                              |
| Single OCR pass without validation        | Simpler code               | Silent data corruption, accounting errors                           | Never                                              |
| Implementing chat without security review | Faster time-to-market      | Data breaches, regulatory liability, exploitability                 | Never                                              |

---

## Integration Gotchas

| Integration             | Common Mistake                                  | Correct Approach                                                                          |
| ----------------------- | ----------------------------------------------- | ----------------------------------------------------------------------------------------- |
| OpenAI API              | No request validation, unbounded context        | Validate inputs, set max tokens, implement retry with backoff                             |
| Email providers (Gmail) | Ignoring rate limits, no refresh token rotation | Implement exponential backoff, handle 429 errors gracefully, refresh tokens before expiry |
| Bank APIs               | Storing credentials improperly, no encryption   | Encrypt at rest, use OAuth tokens, implement token rotation                               |
| PDF parsing             | Assuming single format, no error handling       | Support multiple formats, validate extracted data, fallback to manual entry               |

---

## Performance Traps

| Trap                                  | Symptoms                                 | Prevention                                          | When It Breaks                       |
| ------------------------------------- | ---------------------------------------- | --------------------------------------------------- | ------------------------------------ |
| Real-time AI categorization on import | Import takes 10+ seconds per transaction | Batch categorization async, show progress           | At >50 transactions imported at once |
| Chatbot context window too large      | Responses slow, costs high, context lost | Implement conversation summarization, limit context | At >20 messages in conversation      |
| Email processing sequential           | Import queue backs up, users wait hours  | Implement parallel processing with queue            | At >100 emails to process daily      |
| OCR on large PDFs                     | Memory exhaustion, timeouts              | Stream processing, page-by-page extraction          | PDFs >10 pages                       |

---

## Security Mistakes

| Mistake                                          | Risk                                      | Prevention                                 |
| ------------------------------------------------ | ----------------------------------------- | ------------------------------------------ |
| Chatbot can access all user data without scoping | Data breach, unauthorized access          | Implement row-level security in queries    |
| OAuth tokens stored unencrypted                  | Token theft, account takeover             | Encrypt tokens at rest                     |
| Email credentials in code                        | Credentials exposed in repo               | Use environment variables, secrets manager |
| No rate limiting on AI endpoints                 | Cost explosion from abuse                 | Implement per-user rate limits             |
| Chat logs not encrypted                          | Sensitive financial conversations exposed | Encrypt chat logs at rest                  |

---

## UX Pitfalls

| Pitfall                                  | User Impact                          | Better Approach                                  |
| ---------------------------------------- | ------------------------------------ | ------------------------------------------------ |
| Chatbot gives specific financial advice  | Users make bad decisions based on AI | Restrict to information queries, add disclaimers |
| "Works in demo" vs "works in production" | Features fail on real email formats  | Test with 100+ real emails before launch         |
| Household members see all transactions   | Privacy violation, broken trust      | Implement granular permission matrix             |
| No feedback when extraction fails        | User thinks feature doesn't work     | Show clear status: "3 emails need review"        |

---

## "Looks Done But Isn't" Checklist

- [ ] **AI Chatbot:** Has security testing been done? (not just functional testing)
- [ ] **AI Chatbot:** Is there a way to report incorrect advice?
- [ ] **Email Extraction:** Can users see what failed and why?
- [ ] **Email Extraction:** Is there a manual override for failed extractions?
- [ ] **Household Privacy:** Can parents hide specific categories from children?
- [ ] **Household Privacy:** Can users see who has viewed their data?
- [ ] **Allowances:** Are there notification settings (not just on/off)?
- [ ] **Data Quality:** What's the categorization accuracy? Is it measured?

---

## Recovery Strategies

| Pitfall                         | Recovery Cost | Recovery Steps                                                                        |
| ------------------------------- | ------------- | ------------------------------------------------------------------------------------- |
| AI gives bad advice             | HIGH          | Implement immediate response recall, add to training exclusion, audit similar queries |
| OCR misreads amount             | MEDIUM        | Add post-processing validation, allow user correction                                 |
| Privacy breach in household     | VERY HIGH     | Implement audit logging, add permission matrix retroactively                          |
| Email extraction silently fails | LOW           | Add failure dashboard, show users what's wrong                                        |

---

## Pitfall-to-Phase Mapping

| Pitfall               | Prevention Phase            | Verification                                                   |
| --------------------- | --------------------------- | -------------------------------------------------------------- |
| AI Hallucinations     | Phase 1: Chatbot Core       | Test with 100+ adversarial queries, measure hallucination rate |
| Chatbot Security      | Phase 1: Chatbot Core       | Security audit with penetration testing                        |
| Silent Email Failures | Phase 2: Email Integration  | User testing shows they know when extraction fails             |
| OCR Character Errors  | Phase 2: Email Integration  | Test with 50+ diverse document formats                         |
| Privacy Controls      | Phase 3: Household Features | User research validates controls meet family needs             |
| Allowance UX          | Phase 3: Household Features | Family user testing shows adoption                             |
| Data Quality          | Phase 1: Chatbot Core       | Data audit shows categorization accuracy >85%                  |

---

## Sources

- Trading Central: "The 7 top pitfalls of AI chatbots in the financial sector" (May 2025)
- Corporate Compliance Insights: "I Tested 24 AI Banking Chatbots; They Were All Exploitable" (January 2026)
- Giskard: "When AI financial advice goes wrong: ChatGPT, Copilot, and Gemini failed UK consumers" (December 2025)
- Aveni: "AI Hallucinations in Financial Services" (October 2025)
- Veryfi: "Overcoming Common Challenges in Invoice Data Extraction" (September 2024)
- Conexiom: "The 6 Biggest OCR Problems and How to Overcome Them" (October 2024)
- ChatFin: "Why Finance Automation Projects Fail" (February 2026)
- UNOSQUARE: "AI Development Mistakes That Cost Companies Millions" (January 2026)
- Project codebase: CONCERNS.md (documented existing issues)

---

_Pitfalls research for: AI-Powered Finance Management System_
_Researched: 2026-03-08_
