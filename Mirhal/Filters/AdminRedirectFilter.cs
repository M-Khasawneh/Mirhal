using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace Mirhal.Filters
{
    public class AdminRedirectFilter : ActionFilterAttribute
    {
        public override void OnActionExecuting(ActionExecutingContext context)
        {
            var user = context.HttpContext.User;
            if (user.Identity?.IsAuthenticated == true && user.IsInRole("SystemOwner"))
            {
                var controller = context.RouteData.Values["controller"]?.ToString();
                var action = context.RouteData.Values["action"]?.ToString();

                if (controller == "Admin")
                {
                    return;
                }
                if (controller == "Account" && action == "Logout")
                {
                    return;
                }
                if (HttpMethods.IsGet(context.HttpContext.Request.Method))
                {
                    context.Result = new RedirectToActionResult("Index", "Admin", null);
                }
                else
                {
                    context.Result = new StatusCodeResult(StatusCodes.Status403Forbidden);
                }
            }
        }
    }
}
