using Mirhal.Models.Enums;
namespace Mirhal.Models.Entities

{
    public class Car
    {
        public int CarId { get; set; }
        public int CompanyId { get; set; }
        public string CarName { get; set; } = null!;
        public string? Description { get; set; } 
        public string Model { get; set; }=null!;
        public int Year { get; set; }
        public int Seats {  get; set; }
        public decimal DailyPrice { get; set; }
        public  bool IsHidden { get; set; }=false;
        public bool IsArchived { get; set; } = false;
        public DateTime CreatedAt { get; set; } =DateTime.UtcNow;
        public DateTime? UpdatedAt { get; set; }
        public EngineType EngineType { get; set; }
        public Transmission Transmission { get; set; }

        public  Company Company { get; set; } = null!;
        public ICollection<CarImage>CarImages { get; set; }=new List<CarImage>();
        public ICollection<Booking>Bookings { get; set; }= new List<Booking>();

    }
}
