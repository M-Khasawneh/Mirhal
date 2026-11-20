using Microsoft.AspNetCore.Identity;
using Mirhal.Models.Enums;
namespace Mirhal.Models.Entities
{
    public class Booking
    {
        public int BookingId { get; set; }
        public int CarId { get; set; }

        public string CustomerId { get; set; } = null!;
         public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

         public decimal DailyPrice {  get; set; }
        public decimal TotalPrice { get; set; }
        public decimal DepositPercentage { get; set; }
        public decimal DepositAmount { get; set; }
        public string CustomerIdImagePath { get; set; } = null!;
        public string? CancellationReason { get; set; }
         public BookingStatus Status { get; set; }

        public Car Car { get; set; } = null!;
        public ICollection<Payment> Payments { get; set; }= new List<Payment>();
        public Commission? Commission { get; set; }
        public ApplicationUser Customer { get; set; } = null!;


    }
}
