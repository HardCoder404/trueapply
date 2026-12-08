export const clerkAppearance = {
  variables: {
    colorPrimary: "#6c5ce7",
    colorPrimaryForeground: "#ffffff",
    colorBackground: "#ffffff",
    colorForeground: "#0d0d14",
    colorMutedForeground: "#5f6075",
    colorMuted: "#f4f4f8",
    colorInput: "#ffffff",
    colorInputForeground: "#0d0d14",
    colorBorder: "#e6e6ef",
    colorRing: "#8b7cf6",
    colorNeutral: "#0d0d14",
    colorDanger: "#e5484d",
    colorSuccess: "#1b9a55",
    colorWarning: "#b45309",
    colorShadow: "rgba(28,25,80,0.14)",
    borderRadius: "0.875rem",
    fontFamily: "var(--font-sans)",
    fontFamilyButtons: "var(--font-sans)",
  },
  elements: {
    cardBox: "rounded-3xl! border border-border shadow-soft!",
    card: "rounded-3xl! bg-card",
    footer: "bg-transparent",
    headerTitle: "font-bold tracking-tight",
    formButtonPrimary: "h-11! rounded-full! bg-brand! shadow-none md:h-10!",
    socialButtonsBlockButton: "h-11! rounded-full! border-border md:h-10!",
    formFieldInput:
      "h-11! max-h-none! rounded-full! border! border-[#d3d4df]! px-4! shadow-none! md:h-10!",
    // The six boxes of the email code: Clerk draws their edge as a faint
    // shadow that disappears on white and caps their height at 36px, so give
    // each one a real border. The squares step down with the screen so all
    // six still fit on a 320px phone.
    otpCodeFieldInputs: "justify-center gap-1! min-[360px]:gap-1.5! sm:gap-2.5!",
    otpCodeFieldInput:
      "size-9! max-h-none! flex-none! min-[360px]:size-10! sm:size-12! rounded-[0.75rem]! border-[1.5px]! border-solid! border-[#b6b8ca]! bg-white! text-lg! font-semibold! shadow-none! data-[status=selected]:border-primary! data-[status=selected]:ring-2! data-[status=selected]:ring-primary/25!",
    formFieldInputShowPasswordButton: "size-11! md:size-8!",
    footerActionLink: "tap-target font-semibold text-primary!",
    userButtonTrigger: "size-11! rounded-full",
    userButtonAvatarBox: "size-9",
  },
  options: {
    // The site runs on Clerk's development instance until it has its own
    // domain; hide Clerk's "Development mode" strip from visitors.
    unsafe_disableDevelopmentModeWarnings: true,
  },
} as const;
