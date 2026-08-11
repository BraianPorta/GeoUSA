export type StateSummary = {
  name: string;
  code: string;
  cases: number;
  newCases: number;
  hasCovidData: boolean;
  hospitalized: number;
  hospitalizedCurrently: number;
  totalTests: number;
  population: number;
};

export type StateSelectionChange = {
  code: string;
  checked: boolean;
};
