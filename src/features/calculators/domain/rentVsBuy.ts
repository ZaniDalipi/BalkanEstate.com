/**
 * Rent vs buy: what renting and buying cost over a horizon, and the year buying
 * starts to pay off. Pure functions, no React. The figures are the ones the
 * calculator has always shown (pinned by the characterization tests).
 */

export interface CalculationInputs {
  estimatedRent: number;
  planningToStay: number;
  downPaymentPercent: number;
  interestRate: number;
  loanTerm: number;
  propertyTaxes: number;
  homeInsurance: number;
  maintenance: number;
  homeAppreciation: number;
  rentIncrease: number;
  closingCostsPercent: number;
  sellingCostsPercent: number;
  investmentReturnPercent: number;
}

export interface CalculationResults {
  totalRentCost: number;
  netBuyCost: number;
  breakEvenYear?: number;
  yearlyBreakdown: {
    year: number;
    rentCost: number;
    buyCost: number;
    homeValue: number;
  }[];
}

/** The editable assumptions, as typed (strings: a field may be empty while editing). */
export type AdvancedField =
  | 'downPaymentPercent' | 'interestRate' | 'loanTerm' | 'propertyTaxes' | 'homeInsurance'
  | 'maintenance' | 'homeAppreciation' | 'rentIncrease' | 'closingCostsPercent'
  | 'sellingCostsPercent' | 'investmentReturnPercent';

export type AdvancedValues = Record<AdvancedField, string>;

/** The assumptions a visitor starts from; an empty or zero field falls back to them. */
export const ADVANCED_DEFAULTS: AdvancedValues = {
  downPaymentPercent: '20', interestRate: '3.5', loanTerm: '30', propertyTaxes: '1.2',
  homeInsurance: '0.4', maintenance: '1.0', homeAppreciation: '3.0', rentIncrease: '2.5',
  closingCostsPercent: '3.0', sellingCostsPercent: '6.0', investmentReturnPercent: '7.0',
};

/** A rent suggestion for a price: the monthly rent at a ~4% gross yield. */
export const suggestedRentFor = (propertyPrice: number): number => Math.round(propertyPrice / 300);

/** Parse what was typed; empty, zero or invalid values take the default. */
export function parseRentVsBuyInputs(
  typedRent: string, suggestedRent: number, planningToStay: number, advanced: AdvancedValues,
): CalculationInputs {
  const num = (field: AdvancedField) => Number(advanced[field]) || Number(ADVANCED_DEFAULTS[field]);
  return {
    estimatedRent: Number(typedRent) || suggestedRent,
    planningToStay,
    downPaymentPercent: num('downPaymentPercent'),
    interestRate: num('interestRate'),
    loanTerm: num('loanTerm'),
    propertyTaxes: num('propertyTaxes'),
    homeInsurance: num('homeInsurance'),
    maintenance: num('maintenance'),
    homeAppreciation: num('homeAppreciation'),
    rentIncrease: num('rentIncrease'),
    closingCostsPercent: num('closingCostsPercent'),
    sellingCostsPercent: num('sellingCostsPercent'),
    investmentReturnPercent: num('investmentReturnPercent'),
  };
}

export interface Verdict {
  decision: 'Buy' | 'Rent';
  /** How much the cheaper option saves over the horizon. */
  savings: number;
  breakEvenYear?: number;
}

/** Buying wins only when it is strictly cheaper. */
export function rentVsBuyVerdict({ totalRentCost, netBuyCost, breakEvenYear }: CalculationResults): Verdict {
  return netBuyCost < totalRentCost
    ? { decision: 'Buy', savings: totalRentCost - netBuyCost, breakEvenYear }
    : { decision: 'Rent', savings: netBuyCost - totalRentCost, breakEvenYear };
}

/** Total cost of renting vs the net cost of buying over `inputs.planningToStay` years. */
export function compareRentAndBuy(propertyPrice: number, inputs: CalculationInputs): CalculationResults {
  const {
    estimatedRent: rentValue,
    planningToStay: years,
    loanTerm: termYears,
    downPaymentPercent: dpPercent,
    interestRate: ratePercent,
    propertyTaxes: taxPercent,
    homeInsurance: insurancePercent,
    maintenance: maintenancePercent,
    homeAppreciation: appreciationPercent,
    rentIncrease: rentIncreasePercent,
    closingCostsPercent: closingCosts,
    sellingCostsPercent: sellingCosts,
    investmentReturnPercent: investmentReturn,
  } = inputs;

  // --- RENT CALCULATION ---
  let totalRentCost = 0;
  let currentAnnualRent = rentValue * 12;
  const yearlyRentCosts: number[] = [];

  for (let i = 0; i < years; i++) {
    totalRentCost += currentAnnualRent;
    yearlyRentCosts.push(currentAnnualRent);
    currentAnnualRent *= (1 + rentIncreasePercent / 100);
  }

  // Opportunity cost of down payment + closing costs if invested
  const downPaymentAmount = propertyPrice * (dpPercent / 100);
  const closingCostsAmount = propertyPrice * (closingCosts / 100);
  const totalInitialCash = downPaymentAmount + closingCostsAmount;
  
  const opportunityCost = totalInitialCash * Math.pow(1 + investmentReturn / 100, years) - totalInitialCash;

  // --- BUY CALCULATION ---
  const loanPrincipal = propertyPrice - downPaymentAmount;

  // Mortgage calculation
  const monthlyRate = (ratePercent / 100) / 12;
  const numberOfPayments = termYears * 12;
  const paymentsMade = Math.min(years * 12, numberOfPayments);

  let monthlyPayment = 0;
  if (monthlyRate > 0) {
    monthlyPayment = loanPrincipal * (monthlyRate * Math.pow(1 + monthlyRate, numberOfPayments)) / 
                    (Math.pow(1 + monthlyRate, numberOfPayments) - 1);
  } else {
    monthlyPayment = loanPrincipal / numberOfPayments;
  }

  const totalMortgagePaid = monthlyPayment * paymentsMade;

  // Remaining principal calculation
  let remainingPrincipal = 0;
  if (monthlyRate > 0 && paymentsMade < numberOfPayments) {
    remainingPrincipal = loanPrincipal * 
      (Math.pow(1 + monthlyRate, numberOfPayments) - Math.pow(1 + monthlyRate, paymentsMade)) / 
      (Math.pow(1 + monthlyRate, numberOfPayments) - 1);
  }

  const principalPaid = loanPrincipal - remainingPrincipal;
  const interestPaid = totalMortgagePaid - principalPaid;

  // Year-by-year breakdown
  let currentPropertyValue = propertyPrice;
  let totalTaxesPaid = 0;
  let totalInsurancePaid = 0;
  let totalMaintenancePaid = 0;
  const yearlyBreakdown = [];

  for (let year = 1; year <= years; year++) {
    // Annual costs based on current property value
    const annualTaxes = currentPropertyValue * (taxPercent / 100);
    const annualInsurance = currentPropertyValue * (insurancePercent / 100);
    const annualMaintenance = currentPropertyValue * (maintenancePercent / 100);
    
    totalTaxesPaid += annualTaxes;
    totalInsurancePaid += annualInsurance;
    totalMaintenancePaid += annualMaintenance;

    // Appreciate property value
    currentPropertyValue *= (1 + appreciationPercent / 100);

    yearlyBreakdown.push({
      year,
      rentCost: yearlyRentCosts[year - 1] || 0,
      buyCost: annualTaxes + annualInsurance + annualMaintenance + (interestPaid / years),
      homeValue: currentPropertyValue,
    });
  }

  const appreciatedValue = currentPropertyValue;
  const sellingCostsAmount = appreciatedValue * (sellingCosts / 100);
  const netProceedsFromSale = appreciatedValue - remainingPrincipal - sellingCostsAmount;

  // Total costs for buying
  const totalBuyCosts = interestPaid + totalTaxesPaid + totalInsurancePaid + 
                       totalMaintenancePaid + closingCostsAmount + sellingCostsAmount;
  
  const netBuyCost = totalBuyCosts + opportunityCost - (netProceedsFromSale - downPaymentAmount);

  // Calculate break-even point
  let breakEvenYear: number | undefined;
  for (let year = 1; year <= years; year++) {
    const cumulativeRent = yearlyRentCosts.slice(0, year).reduce((sum, cost) => sum + cost, 0);
    
    // Simplified buy cost for break-even calculation
    const yearBuyCost = interestPaid * (year / years) + 
                       totalTaxesPaid * (year / years) + 
                       totalInsurancePaid * (year / years) + 
                       totalMaintenancePaid * (year / years) + 
                       closingCostsAmount + 
                       opportunityCost * (year / years);
    
    if (yearBuyCost < cumulativeRent) {
      breakEvenYear = year;
      break;
    }
  }

  return {
    totalRentCost: Math.max(0, totalRentCost),
    netBuyCost: Math.max(0, netBuyCost),
    breakEvenYear,
    yearlyBreakdown,
  };
}
