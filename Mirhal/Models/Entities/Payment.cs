using Mirhal.Models.Enums;
namespace Mirhal.Models.Entities
{
    public class Payment
    {
        public int PaymentId { get; set; }
        public int BookingId { get; set; }
        public decimal Amount { get; set; }
        public PaymentStatus Status { get; set; }
        public string PaymentMethod { get; set; } = null!;
        public string? TransactionReference { get; set; }
        public DateTime CreatedAt { get; set; }= DateTime.UtcNow;
        public DateTime? PaidAt { get; set; }

        public Booking Booking { get; set; } = null!;
        public ICollection<Refund>Refunds { get; set; }= new List<Refund>();
    }
}
