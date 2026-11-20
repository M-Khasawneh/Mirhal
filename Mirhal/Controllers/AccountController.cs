using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.UI.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using Microsoft.AspNetCore.Rewrite;
using Microsoft.EntityFrameworkCore;
using Mirhal.Data;
using Mirhal.Models.Entities;
using Mirhal.Services;
using Mirhal.ViewModels;
using Microsoft.AspNetCore.RateLimiting;
namespace Mirhal.Controllers
{
    public class AccountController : Controller
    {
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly SignInManager<ApplicationUser> _signInManager;
        private readonly ApplicationDbContext _context;
        private readonly IEmailSender _emailSender;
        private readonly ILogger<AccountController> _logger;
        private readonly EmailCooldownService _emailCooldownService;
        public AccountController(
            UserManager<ApplicationUser> usermanager,
            SignInManager<ApplicationUser> signInManager,
            ApplicationDbContext context,
            IEmailSender emailSender,
            ILogger<AccountController> logger,
            EmailCooldownService emailCooldownService)
        {
            _userManager = usermanager;
            _signInManager = signInManager;
            _context = context;
            _emailSender = emailSender;
            _logger = logger;
            _emailCooldownService = emailCooldownService;
        }
        [HttpGet]
        public IActionResult Register()
        {
            return View();
        }

        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> Register(RegisterCustomerViewModel register)
        {
            if (!ModelState.IsValid)
            {
                return View (register);
            }
            await using var transaction = await _context.Database.BeginTransactionAsync();
            var user = new ApplicationUser()
            {
                FullName=register.FullName,
                Email = register.Email,
                PhoneNumber = register.PhoneNumber,
                UserName=register.Email

            };
                
            var result= await _userManager.CreateAsync(user,register.Password);

            if (!result.Succeeded)
            {
                foreach(var error in result.Errors)
                {
                    ModelState.AddModelError("", error.Description);
                }
                await transaction.RollbackAsync();
                return View(register);

            }

            var roleResult = await _userManager.AddToRoleAsync(user, "Customer");
            if (!roleResult.Succeeded)
            {
                foreach (var error in roleResult.Errors)
                {
                    ModelState.AddModelError("", error.Description);
                }
                await transaction.RollbackAsync();
                return View(register);
            }
            await transaction.CommitAsync();
            var token = await _userManager.GenerateEmailConfirmationTokenAsync(user);
            var callbackUrl = Url.Action("ConfirmEmail", "Account", new { userId = user.Id, token = token },Request.Scheme);


            if (callbackUrl==null)
            {
                return StatusCode(500, "Could not generate confirmation link.");
            }
            var htmlMessage = EmailTemplates.ConfirmationEmail(callbackUrl);
            try
            {
                await _emailSender.SendEmailAsync(
                    user.Email!,
                    "Confirm Your Mirhal Account",
                    htmlMessage
                );
            }
            catch (Exception)
            {
                TempData["ErrorMessage"] =
                    "We couldn't process your request right now. Please try again later.";

                return RedirectToAction("Login", "Account");
            }

            TempData["InfoMessage"] = "Account created successfully. Please check your email to confirm your account.";

            return RedirectToAction("Login", "Account");

        }



        [HttpGet]
        public async Task<IActionResult> ConfirmEmail(string userId,string token)
        {
            if (string.IsNullOrEmpty(userId)||string.IsNullOrEmpty(token))
            {
                return BadRequest("Invalid confirmation link.");
            }

            var user =await _userManager.FindByIdAsync(userId);
            if (user==null)
            {
                return BadRequest("Invalid confirmation link.");

            }
            var result=await _userManager.ConfirmEmailAsync(user, token);
            if (result.Succeeded)
            {
                TempData["SuccessMessage"] = "Your email has been confirmed successfully. You can now log in.";

                return RedirectToAction("Login", "Account");

            }
            return BadRequest("Email confirmation failed.");
        }

        [HttpGet]
        public IActionResult Login()
        {
            return View();
        }

        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> Login(LoginViewModel login)
        {

            if (!ModelState.IsValid)
            {
                return View(login);
            }
            var user = await _userManager.FindByEmailAsync(login.Email);
            if (user==null)
            {
                ModelState.AddModelError("", "Email or Password invalid");
                return View(login);
            }
            var result = await _signInManager.PasswordSignInAsync(user, login.Password, login.RememberMe, lockoutOnFailure: true);

            if (result.IsNotAllowed)
            {
                ModelState.AddModelError("", "Please confirm your email address before logging in.");
                return View(login);
            }
            if (result.IsLockedOut)
            {
                ModelState.AddModelError("", "Your account is temporarily locked. Please try again later.");
                return View(login);
            }

            if (!result.Succeeded)
            {
                ModelState.AddModelError("", "Email or Password invalid");
                return View(login);
            }

            return RedirectToAction("Index", "Home");
        }

        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> Logout()
        {
            await _signInManager.SignOutAsync();
            return RedirectToAction("Index", "Home");
            
        }

        [HttpPost]
        [ValidateAntiForgeryToken]
        [EnableRateLimiting("ResendEmailPolicy")]
        public async Task<IActionResult> ResendConfirmationEmail(
    ResendConfirmationEmailViewModel resendConfirmation)
        {
            if (!ModelState.IsValid)
            {
                TempData["InfoMessage"] =
                    "Please enter a valid email address.";

                return RedirectToAction("Login", "Account");
            }

            TempData["ResendCooldownExpiresAt"] =
    DateTimeOffset.UtcNow.AddSeconds(30)
        .ToUnixTimeMilliseconds()
        .ToString();

            TempData["InfoMessage"] =
                "If your account requires confirmation, a verification email will be sent.";

            var user = await _userManager.FindByEmailAsync(
                resendConfirmation.Email);

            if (user == null)
            {
                return RedirectToAction("Login", "Account");
            }

            var confirmEmail =
                await _userManager.IsEmailConfirmedAsync(user);

            if (confirmEmail)
            {
                return RedirectToAction("Login", "Account");
            }

            if (!_emailCooldownService.TryStartCooldown(user.Id))
            {
                return RedirectToAction("Login", "Account");
            }

            try
            {
                var token =
                    await _userManager.GenerateEmailConfirmationTokenAsync(user);

                var callbackUrl = Url.Action(
                    "ConfirmEmail",
                    "Account",
                    new
                    {
                        userId = user.Id,
                        token = token
                    },
                    Request.Scheme
                );

                if (callbackUrl == null)
                {
                    _logger.LogError(
                        "Could not generate confirmation link.");
                }
                else
                {
                    var htmlMessage =
                        EmailTemplates.ConfirmationEmail(callbackUrl);

                    await _emailSender.SendEmailAsync(
                        user.Email!,
                        "Confirm Your Mirhal Account",
                        htmlMessage
                    );
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(
                    ex,
                    "Failed to resend confirmation email."
                );
            }

            return RedirectToAction("Login", "Account");
        }
    }
}
