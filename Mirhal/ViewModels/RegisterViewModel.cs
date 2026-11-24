namespace Mirhal.ViewModels
{
    public class RegisterViewModel
    {
        public RegisterCustomerViewModel Customer { get; set; } = new();
        public RegisterBusinessOwnerViewModel BusinessOwner { get; set; } = new();
    }
}
