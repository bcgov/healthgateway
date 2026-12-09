/** Defines each page's title, shared by its heading, breadcrumb, tab, navigation bar and back button label. */
export const PageTitles = {
    AcceptTermsOfService: "Update to our Terms of Service",
    AcceptTermsOfServiceShort: "Terms of Service Update", // shorter to fit on native
    Dependents: "Dependents",
    Download: "Download",
    HealthRecords: "Health Records",
    Home: "Home",
    LogIn: "Log In",
    OtherRecordSources: "Other record sources",
    Profile: "Profile",
    Registration: "Registration",
    Security: "Security",
    Services: "Services",
    TermsOfService: "Terms of Service",
} as const;

/**
 * Returns the heading of a dependent's Health Records page.
 * @param name The dependent's formatted name.
 * @returns The page's heading.
 */
export const dependentHealthRecordsTitle = (name: string) =>
    `${PageTitles.HealthRecords} for ${name}`;
