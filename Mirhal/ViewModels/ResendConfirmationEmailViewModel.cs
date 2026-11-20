using System.ComponentModel.DataAnnotations;

namespace Mirhal.ViewModels
{
    public class ResendConfirmationEmailViewModel
    {
        [Required]
        [EmailAddress]
        public string Email { get; set; } = null!;
    }
}
