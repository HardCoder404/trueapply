// A company's logo is square and its cover a wide banner. Both are drawn to
// these sizes in the browser before upload and checked like a seeker's cover.
export const companyImageSize = {
  logo: { width: 256, height: 256 },
  cover: { width: 1600, height: 400 },
} as const;

export type CompanyImageKind = keyof typeof companyImageSize;

// The address carries the upload time, so an address never changes what it
// returns and can be cached for good.
export function companyImageUrl(
  companyId: string,
  kind: CompanyImageKind,
  updatedAt: Date | null | undefined,
) {
  return updatedAt
    ? `/api/company-image/${companyId}/${kind}/${updatedAt.getTime()}`
    : null;
}
