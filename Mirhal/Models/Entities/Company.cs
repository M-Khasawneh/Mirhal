using Mirhal.Models.Enums;
using System.ComponentModel.DataAnnotations;
namespace Mirhal.Models.Entities
{
    public class Company
    {
        public int CompanyId { get; set; }
        public string UserId { get; set; } = null!;
        public string CompanyName { get; set; } = null!;
        public string? CompanyDescription { get; set; }
        public string CompanyPhone { get; set; } = null!;
        public string? Address { get; set; }
        public string City { get; set; } = null!;
        public decimal? DepositPercentage { get; set; }
        public string? LogoPath { get; set; }


        [ConcurrencyCheck]
        public bool IsSuspended { get; set; } = false;


        [ConcurrencyCheck]
        public CompanyApprovalStatus Status { get; set; }

        public ICollection<Car> Cars { get; set; } = new List<Car>();
        public ICollection<CompanyDocument> CompanyDocuments { get; set; } = new List<CompanyDocument>();
        public ApplicationUser User { get; set; } = null!;

    }
}
