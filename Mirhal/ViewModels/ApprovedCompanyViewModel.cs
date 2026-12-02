namespace Mirhal.ViewModels
{
    public class ApprovedCompanyViewModel
    {
        public int CompanyId { get; set; }
        public string CompanyName { get; set; } = null!;
        public string OwnerName { get; set; } = null!;
        public string CompanyPhone { get; set; } = null!;
        public string City { get; set; } = null!;
        public bool IsSuspended { get; set; }

    }
}
