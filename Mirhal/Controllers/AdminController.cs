using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Mirhal.Controllers
{
    [Authorize(Policy = "AdminAccess")]
    public class AdminController : Controller
    {
        public IActionResult Index()
        {
            return Content("Welcome Admin");
        }


    }
}
