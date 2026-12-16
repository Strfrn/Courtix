export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatRoleLabel(role: string): string {
  switch (role) {
    case "PLAYER":
      return "Pemain";
    case "VENUE_OWNER":
      return "Pemilik Venue";
    case "CASHIER":
      return "Staf Kasir";
    default:
      return role;
  }
}
