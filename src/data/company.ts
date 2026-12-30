export interface CompanyProfile {
  name: string;
  email: string;
  phone: string;
  website: string;
  address: string;
  logo: string;
}

export const defaultCompany: CompanyProfile = {
  name: "Prime Vista Journey",
  email: "info@primevistajourney.com",
  phone: "+91 93102 95635",
  website: "www.primevistajourney.com",
  address: "Travel Land India Private Limited",
  logo: "./logo1.PNG",
};

export const getCompanyProfile = (): CompanyProfile => {
  if (typeof window === "undefined") return defaultCompany;
  try {
    const saved = localStorage.getItem("pvj.company");
    return saved
      ? { ...defaultCompany, ...(JSON.parse(saved) as Partial<CompanyProfile>) }
      : defaultCompany;
  } catch {
    return defaultCompany;
  }
};
