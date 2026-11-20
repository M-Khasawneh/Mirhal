using Mirhal.Models.Enums;
namespace Mirhal.Models.Entities
{
    public class Commission
    {
        public int CommissionId { get; set; }
        public int BookingId { get; set; }
        public decimal Percentage { get; set; }
        public decimal Amount { get; set; }
        public CommissionStatus Status { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? PaidAt { get; set; }
        public Booking Booking { get; set; } = null!;
    }
}
