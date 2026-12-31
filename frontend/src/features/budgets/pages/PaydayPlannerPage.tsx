import { useEffect, useState } from 'react';
import { useUserSettings } from '@/hooks/useUserSettings';
import { settingsApi } from '@services/api';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/design-system';
import { FormInput } from '@/components/ui/form-input';
import { PageTitle } from '@/components/ui/PageTitle';
import { ArrowLeft, ArrowRight, Plus, Trash2, PartyPopper, AlertTriangle } from 'lucide-react';

const CATEGORY_DEFAULTS: Record<string, number> = {
  'Food & Groceries': 6000,
  Transport: 2500,
  Subscriptions: 1500,
  'Gym & Health': 1500,
  'Shopping & Misc': 2000,
};
const CATEGORIES = Object.keys(CATEGORY_DEFAULTS);

interface CreditCard {
  bank: string;
  amount: number;
}
interface BankAccount {
  name: string;
  purpose: string;
}

const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const roundTo500 = (n: number) => Math.round(n / 500) * 500;

function classifyAccount(purpose: string): 'salary' | 'daily' | 'savings' | 'other' {
  const p = purpose.toLowerCase();
  if (p.includes('salary')) return 'salary';
  if (p.includes('saving')) return 'savings';
  if (p.includes('daily') || p.includes('expense')) return 'daily';
  return 'other';
}

function extractAmount(lines: string[] | undefined, pattern: RegExp): number | undefined {
  for (const line of lines || []) {
    if (pattern.test(line)) {
      const match = line.match(/[\d,]+(\.\d+)?/);
      if (match) return Number(match[0].replace(/,/g, ''));
    }
  }
  return undefined;
}

export default function PaydayPlannerPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const TOTAL_STEPS = 8;

  const [salary, setSalary] = useState<number | ''>('');
  const [rent, setRent] = useState<number | ''>('');
  const [sendsHome, setSendsHome] = useState<boolean | null>(null);
  const [familyTransfer, setFamilyTransfer] = useState<number | ''>('');
  const [mobile, setMobile] = useState<number | ''>('');
  const [hasCards, setHasCards] = useState<boolean | null>(null);
  const [cards, setCards] = useState<CreditCard[]>([{ bank: '', amount: 0 }]);
  const [accounts, setAccounts] = useState<BankAccount[]>([{ name: '', purpose: '' }]);
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(new Set());
  const [categoryAmounts, setCategoryAmounts] = useState<Record<string, number | ''>>({});

  // Prefill salary & fixed bills from what was saved in a previous budget setup
  const { data: savedSettings } = useUserSettings();
  useEffect(() => {
    if (!savedSettings) return;
    const prefs = savedSettings.preferences || {};
    if (prefs.monthlyIncome && salary === '') setSalary(prefs.monthlyIncome);
    const savedRent = extractAmount(prefs.fixedExpenses, /rent/i);
    if (savedRent && rent === '') setRent(savedRent);
    const savedMobile = extractAmount(prefs.fixedExpenses, /mobile|internet/i);
    if (savedMobile && mobile === '') setMobile(savedMobile);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedSettings]);

  const next = () => setStep((s) => Math.min(s + 1, TOTAL_STEPS));
  const back = () => (step > 1 ? setStep((s) => s - 1) : navigate('/budgets'));

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) => {
      const updated = new Set(prev);
      if (updated.has(cat)) updated.delete(cat);
      else updated.add(cat);
      return updated;
    });
  };

  const finish = () => {
    // Remember salary & fixed bills for next time (mirrors the AI Budget Wizard's persistence)
    const fixedLines = [
      rent !== '' ? `Rent: ${rent}` : null,
      mobile !== '' ? `Mobile/Internet: ${mobile}` : null,
      sendsHome && familyTransfer !== '' ? `Family transfer: ${familyTransfer}` : null,
    ].filter(Boolean) as string[];
    settingsApi
      .update({ monthlyIncome: Number(salary) || undefined, fixedExpenses: fixedLines })
      .catch(() => {});
    next();
  };

  // ==================== STEP 2: computation ====================
  const salaryNum = Number(salary) || 0;
  const rentNum = Number(rent) || 0;
  const familyNum = sendsHome ? Number(familyTransfer) || 0 : 0;
  const mobileNum = Number(mobile) || 0;
  const validCards = hasCards ? cards.filter((c) => c.bank.trim() && c.amount > 0) : [];
  const ccTotal = validCards.reduce((sum, c) => sum + c.amount, 0);
  const validAccounts = accounts.filter((a) => a.name.trim());

  const categoryBreakdown = CATEGORIES.filter((c) => selectedCategories.has(c)).map((cat) => {
    const entered = categoryAmounts[cat];
    const estimated = entered === '' || entered === undefined;
    return {
      category: cat,
      amount: estimated ? CATEGORY_DEFAULTS[cat] : Number(entered),
      estimated,
    };
  });

  const totalFixed = rentNum + familyNum + mobileNum;
  const totalVariable = categoryBreakdown.reduce((sum, c) => sum + c.amount, 0);
  const totalOut = totalFixed + totalVariable + ccTotal;
  const monthlySavings = salaryNum - totalOut;
  const savingsRate = salaryNum > 0 ? (monthlySavings / salaryNum) * 100 : 0;

  const sip = monthlySavings > 0 ? monthlySavings * 0.55 : 0;
  const emergency = monthlySavings > 0 ? monthlySavings * 0.3 : 0;
  const liquid = monthlySavings > 0 ? monthlySavings * 0.15 : 0;
  const emergencyTarget = totalOut * 3;

  const dailyTransfer = roundTo500(totalVariable * 1.1);
  const savingsTransfer = monthlySavings;

  const canProceed = (): boolean => {
    switch (step) {
      case 1:
        return salaryNum > 0;
      case 2:
        return rent !== '';
      case 3:
        return sendsHome !== null && (!sendsHome || familyTransfer !== '');
      case 4:
        return mobile !== '';
      case 5:
        return hasCards !== null;
      case 6:
        return validAccounts.length > 0;
      case 7:
        return true;
      default:
        return true;
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <PageTitle
        title="Payday Planner"
        description="Answer a few questions to build your salary-day money plan"
        actions={
          <Button variant="ghost" onClick={back} className="text-muted-foreground">
            <ArrowLeft className="h-4 w-4" />
            <span className="text-sm font-medium">Back</span>
          </Button>
        }
      />

      {step < TOTAL_STEPS && (
        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-primary transition-all"
            style={{ width: `${(step / (TOTAL_STEPS - 1)) * 100}%` }}
          />
        </div>
      )}

      <div className="bg-card rounded-lg shadow p-4 sm:p-6 space-y-4">
        {step === 1 && (
          <FormInput
            id="salary"
            label="What is your monthly take-home salary?"
            type="number"
            autoFocus
            value={salary}
            onChange={(e) => setSalary(e.target.value === '' ? '' : Number(e.target.value))}
            placeholder="50000"
          />
        )}

        {step === 2 && (
          <FormInput
            id="rent"
            label="What is your monthly rent?"
            type="number"
            autoFocus
            value={rent}
            onChange={(e) => setRent(e.target.value === '' ? '' : Number(e.target.value))}
            placeholder="15000"
            helperText="Enter 0 if you don't pay rent"
          />
        )}

        {step === 3 && (
          <div className="space-y-3">
            <label className="block text-sm font-medium text-foreground">
              Do you send money home to family every month?
            </label>
            <div className="flex gap-2">
              <Button
                variant={sendsHome === true ? 'default' : 'outline'}
                onClick={() => setSendsHome(true)}
              >
                Yes
              </Button>
              <Button
                variant={sendsHome === false ? 'default' : 'outline'}
                onClick={() => {
                  setSendsHome(false);
                  setFamilyTransfer('');
                }}
              >
                No
              </Button>
            </div>
            {sendsHome && (
              <FormInput
                id="family-transfer"
                label="How much do you send home each month?"
                type="number"
                autoFocus
                value={familyTransfer}
                onChange={(e) =>
                  setFamilyTransfer(e.target.value === '' ? '' : Number(e.target.value))
                }
                placeholder="5000"
              />
            )}
          </div>
        )}

        {step === 4 && (
          <FormInput
            id="mobile"
            label="What is your mobile/internet bill?"
            type="number"
            autoFocus
            value={mobile}
            onChange={(e) => setMobile(e.target.value === '' ? '' : Number(e.target.value))}
            placeholder="600"
          />
        )}

        {step === 5 && (
          <div className="space-y-3">
            <label className="block text-sm font-medium text-foreground">
              Do you have any credit cards with dues pending this month?
            </label>
            <div className="flex gap-2">
              <Button
                variant={hasCards === true ? 'default' : 'outline'}
                onClick={() => setHasCards(true)}
              >
                Yes
              </Button>
              <Button
                variant={hasCards === false ? 'default' : 'outline'}
                onClick={() => setHasCards(false)}
              >
                No
              </Button>
            </div>
            {hasCards && (
              <div className="space-y-2">
                {cards.map((card, i) => (
                  <div key={i} className="flex gap-2 items-end">
                    <FormInput
                      id={`card-bank-${i}`}
                      label="Bank"
                      value={card.bank}
                      onChange={(e) => {
                        const updated = [...cards];
                        updated[i] = { ...updated[i], bank: e.target.value };
                        setCards(updated);
                      }}
                      placeholder="HDFC"
                      containerClassName="flex-1"
                    />
                    <FormInput
                      id={`card-amount-${i}`}
                      label="Amount due"
                      type="number"
                      value={card.amount || ''}
                      onChange={(e) => {
                        const updated = [...cards];
                        updated[i] = { ...updated[i], amount: Number(e.target.value) || 0 };
                        setCards(updated);
                      }}
                      placeholder="8000"
                      containerClassName="flex-1"
                    />
                    {cards.length > 1 && (
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Remove card"
                        onClick={() => setCards(cards.filter((_, idx) => idx !== i))}
                        className="text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                ))}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCards([...cards, { bank: '', amount: 0 }])}
                >
                  <Plus className="h-4 w-4" /> Add card
                </Button>
              </div>
            )}
          </div>
        )}

        {step === 6 && (
          <div className="space-y-3">
            <label className="block text-sm font-medium text-foreground">
              How many bank accounts do you use? Tell me their purpose.
            </label>
            <div className="space-y-2">
              {accounts.map((acc, i) => (
                <div key={i} className="flex gap-2 items-end">
                  <FormInput
                    id={`acc-name-${i}`}
                    label="Account name"
                    value={acc.name}
                    onChange={(e) => {
                      const updated = [...accounts];
                      updated[i] = { ...updated[i], name: e.target.value };
                      setAccounts(updated);
                    }}
                    placeholder="HDFC Savings"
                    containerClassName="flex-1"
                  />
                  <FormInput
                    id={`acc-purpose-${i}`}
                    label="Purpose"
                    value={acc.purpose}
                    onChange={(e) => {
                      const updated = [...accounts];
                      updated[i] = { ...updated[i], purpose: e.target.value };
                      setAccounts(updated);
                    }}
                    placeholder="Salary account"
                    containerClassName="flex-1"
                  />
                  {accounts.length > 1 && (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Remove account"
                      onClick={() => setAccounts(accounts.filter((_, idx) => idx !== i))}
                      className="text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAccounts([...accounts, { name: '', purpose: '' }])}
              >
                <Plus className="h-4 w-4" /> Add account
              </Button>
            </div>
          </div>
        )}

        {step === 7 && (
          <div className="space-y-3">
            <label className="block text-sm font-medium text-foreground">
              Which of these do you spend on monthly?
            </label>
            <div className="space-y-2">
              {CATEGORIES.map((cat) => (
                <div key={cat} className="border border-border rounded-lg p-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedCategories.has(cat)}
                      onChange={() => toggleCategory(cat)}
                      className="h-4 w-4"
                    />
                    <span className="text-sm font-medium text-foreground">{cat}</span>
                  </label>
                  {selectedCategories.has(cat) && (
                    <input
                      aria-label={`Amount for ${cat}`}
                      type="number"
                      value={categoryAmounts[cat] ?? ''}
                      onChange={(e) =>
                        setCategoryAmounts({
                          ...categoryAmounts,
                          [cat]: e.target.value === '' ? '' : Number(e.target.value),
                        })
                      }
                      placeholder={`Roughly how much? (est. ₹${CATEGORY_DEFAULTS[cat].toLocaleString('en-IN')} if unsure)`}
                      className="mt-2 w-full px-3 py-1.5 text-sm border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {step === TOTAL_STEPS && (
          <div className="space-y-5">
            {/* Savings rate banner */}
            <div
              className={`rounded-lg p-4 flex items-center gap-3 ${
                savingsRate < 0
                  ? 'bg-destructive/10'
                  : savingsRate < 20
                    ? 'bg-warning/10'
                    : savingsRate > 40
                      ? 'bg-success/10'
                      : 'bg-primary/10'
              }`}
            >
              {savingsRate > 40 ? (
                <PartyPopper className="h-6 w-6 text-success shrink-0" />
              ) : savingsRate < 20 ? (
                <AlertTriangle
                  className={`h-6 w-6 shrink-0 ${savingsRate < 0 ? 'text-destructive' : 'text-warning'}`}
                />
              ) : null}
              <div>
                <p className="font-semibold text-foreground">
                  Savings rate: {savingsRate.toFixed(0)}%
                </p>
                <p className="text-sm text-muted-foreground">
                  {savingsRate < 0
                    ? `You're overspending by ${inr(-monthlySavings)}. Consider trimming ${categoryBreakdown[0]?.category || 'discretionary spending'} or renegotiating rent.`
                    : savingsRate < 20
                      ? `Below the healthy 20% mark. Try cutting back on ${
                          categoryBreakdown.slice().sort((a, b) => b.amount - a.amount)[0]
                            ?.category || 'variable expenses'
                        }.`
                      : savingsRate > 40
                        ? "Great savings rate. You're set up well for investing more."
                        : "You're on track."}
                </p>
              </div>
            </div>

            {/* Money Flow */}
            <div>
              <h3 className="font-semibold text-foreground mb-2">Money Flow</h3>
              <div className="flex flex-col gap-1.5 text-sm">
                <div className="flex justify-between px-3 py-2 bg-muted rounded-lg">
                  <span>Salary credited</span>
                  <span className="font-semibold">{inr(salaryNum)}</span>
                </div>
                {ccTotal > 0 && (
                  <div className="flex justify-between px-3 py-2 bg-muted rounded-lg ml-4">
                    <span>→ Credit card bills (pay first)</span>
                    <span className="font-semibold text-destructive">-{inr(ccTotal)}</span>
                  </div>
                )}
                <div className="flex justify-between px-3 py-2 bg-muted rounded-lg ml-4">
                  <span>→ Fixed bills (rent, family, mobile)</span>
                  <span className="font-semibold text-destructive">-{inr(totalFixed)}</span>
                </div>
                <div className="flex justify-between px-3 py-2 bg-muted rounded-lg ml-4">
                  <span>→ Daily account transfer</span>
                  <span className="font-semibold text-destructive">-{inr(dailyTransfer)}</span>
                </div>
                <div className="flex justify-between px-3 py-2 bg-primary/10 rounded-lg ml-4">
                  <span>→ Savings account transfer</span>
                  <span className="font-semibold text-primary">{inr(savingsTransfer)}</span>
                </div>
              </div>
            </div>

            {/* Budget Breakdown */}
            <div>
              <h3 className="font-semibold text-foreground mb-2">Budget Breakdown</h3>
              <div className="space-y-1.5 text-sm">
                {[
                  { category: 'Rent', amount: rentNum, estimated: false },
                  ...(familyNum > 0
                    ? [{ category: 'Family transfer', amount: familyNum, estimated: false }]
                    : []),
                  { category: 'Mobile/Internet', amount: mobileNum, estimated: false },
                  ...categoryBreakdown,
                  ...(ccTotal > 0
                    ? [{ category: 'Credit card dues', amount: ccTotal, estimated: false }]
                    : []),
                ].map((row) => (
                  <div
                    key={row.category}
                    className="flex justify-between px-3 py-1.5 border-b border-border last:border-0"
                  >
                    <span>
                      {row.category}
                      {row.estimated && (
                        <span className="text-warning ml-1" title="Estimated">
                          ~ est.
                        </span>
                      )}
                    </span>
                    <span className="font-medium">
                      {inr(row.amount)}{' '}
                      <span className="text-muted-foreground text-xs">
                        ({salaryNum > 0 ? ((row.amount / salaryNum) * 100).toFixed(0) : 0}%)
                      </span>
                    </span>
                  </div>
                ))}
                <div className="flex justify-between px-3 py-2 mt-1 font-semibold border-t border-border pt-2">
                  <span>Total spent</span>
                  <span>
                    {inr(totalOut)} of {inr(salaryNum)}
                  </span>
                </div>
              </div>
            </div>

            {/* Savings split */}
            {monthlySavings > 0 && (
              <div>
                <h3 className="font-semibold text-foreground mb-2">Suggested savings split</h3>
                <div className="grid grid-cols-3 gap-2 text-sm">
                  <div className="bg-muted rounded-lg p-2 text-center">
                    <p className="text-xs text-muted-foreground">SIP (55%)</p>
                    <p className="font-semibold">{inr(sip)}</p>
                  </div>
                  <div className="bg-muted rounded-lg p-2 text-center">
                    <p className="text-xs text-muted-foreground">Emergency (30%)</p>
                    <p className="font-semibold">{inr(emergency)}</p>
                    <p className="text-xs text-muted-foreground">target {inr(emergencyTarget)}</p>
                  </div>
                  <div className="bg-muted rounded-lg p-2 text-center">
                    <p className="text-xs text-muted-foreground">Liquid (15%)</p>
                    <p className="font-semibold">{inr(liquid)}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Accounts */}
            {validAccounts.length > 0 && (
              <div>
                <h3 className="font-semibold text-foreground mb-2">Accounts</h3>
                <div className="space-y-2">
                  {validAccounts.map((acc, i) => {
                    const kind = classifyAccount(acc.purpose);
                    const inAmt =
                      kind === 'salary'
                        ? salaryNum
                        : kind === 'daily'
                          ? dailyTransfer
                          : kind === 'savings'
                            ? savingsTransfer
                            : 0;
                    const outAmt =
                      kind === 'salary'
                        ? ccTotal + totalFixed + dailyTransfer + savingsTransfer
                        : kind === 'daily'
                          ? totalVariable
                          : 0;
                    return (
                      <div key={i} className="border border-border rounded-lg p-3 text-sm">
                        <p className="font-medium text-foreground">
                          {acc.name}{' '}
                          <span className="text-xs text-muted-foreground">({acc.purpose})</span>
                        </p>
                        {kind === 'other' ? (
                          <p className="text-xs text-muted-foreground mt-1">
                            No transactions mapped to this account.
                          </p>
                        ) : (
                          <div className="flex justify-between mt-1 text-xs">
                            <span>In: {inr(inAmt)}</span>
                            <span>Out: {inr(outAmt)}</span>
                            <span className="font-semibold">Balance: {inr(inAmt - outAmt)}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {validCards.map((card, i) => (
                    <div key={`card-${i}`} className="border border-border rounded-lg p-3 text-sm">
                      <div className="flex justify-between">
                        <span className="font-medium text-foreground">{card.bank}</span>
                        <span>{inr(card.amount)}</span>
                      </div>
                      <span className="text-xs text-success">Pay in full on payday</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Payday checklist */}
            <div>
              <h3 className="font-semibold text-foreground mb-2">Payday Checklist</h3>
              <ol className="list-decimal list-inside space-y-1.5 text-sm">
                {validCards.map((card, i) => (
                  <li key={i}>
                    Pay {card.bank} credit card bill: {inr(card.amount)}
                  </li>
                ))}
                <li>Transfer {inr(dailyTransfer)} to your daily expense account</li>
                <li>Transfer {inr(savingsTransfer)} to your savings account</li>
                <li>
                  Schedule fixed bills: rent {inr(rentNum)}
                  {familyNum > 0 && `, family transfer ${inr(familyNum)}`}, mobile/internet{' '}
                  {inr(mobileNum)}
                </li>
              </ol>
            </div>
          </div>
        )}
      </div>

      {step < TOTAL_STEPS && (
        <div className="flex justify-end">
          <Button onClick={step === 7 ? finish : next} disabled={!canProceed()}>
            {step === 7 ? 'Build my budget' : 'Next'}
            {step !== 7 && <ArrowRight className="h-4 w-4" />}
          </Button>
        </div>
      )}

      {step === TOTAL_STEPS && (
        <div className="flex justify-end">
          <Button onClick={() => navigate('/budgets')}>Done</Button>
        </div>
      )}
    </div>
  );
}
