using Microsoft.AspNetCore.Identity;
using Mirhal.Models.Enums;
namespace Mirhal.Models.Entities
{
    public class Company
    {
        public int CompanyId { get; set; }
        public string UserId { get; set; } = null!;
        public string CompanyName { get; set; } = null!;
        public string? CompanyDescription { get; set; }
        public string CompanyPhone { get; set; } = null!;
        public string Address { get; set; } = null!;
        public string City { get; set; }= null!;
        public decimal DepositPercentage { get; set; }
        public string? LogoPath { get; set; }
        public bool IsSuspended { get; set; } = false;

        public CompanyApprovalStatus Status { get; set; }

        public ICollection<Car>Cars { get; set; } = new List<Car>();
        public ICollection<CompanyDocument> CompanyDocuments { get;set; } = new List<CompanyDocument>();
        public ApplicationUser User { get; set; } = null!;

    }
}
