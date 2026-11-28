using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.UI.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Mirhal.Data;
using Mirhal.Models.Entities;
using Mirhal.Models.Enums;
using Mirhal.Services;
using Mirhal.ViewModels;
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
        private readonly FileUploadService _fileUploadService;
        public AccountController(
            UserManager<ApplicationUser> usermanager,
            SignInManager<ApplicationUser> signInManager,
            ApplicationDbContext context,
            IEmailSender emailSender,
            ILogger<AccountController> logger,
            EmailCooldownService emailCooldownService,
            FileUploadService fileUploadService)
        {
            _userManager = usermanager;
            _signInManager = signInManager;
            _context = context;
            _emailSender = emailSender;
            _logger = logger;
            _emailCooldownService = emailCooldownService;
            _fileUploadService = fileUploadService;
        }
        [HttpGet]
        public IActionResult Register()
        {
            return View(new RegisterViewModel());
        }


        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> RegisterCustomer(
            [Bind(Prefix = "Customer")] RegisterCustomerViewModel register)
        {
            if (!ModelState.IsValid)
            {
                return View("Register", new RegisterViewModel { Customer = register });
            }

            await using var transaction = await _context.Database.BeginTransactionAsync();
            var user = new ApplicationUser()
            {
                FullName = register.FullName,
                Email = register.Email,
                PhoneNumber = register.PhoneNumber,
                UserName = register.Email


            };

            var result = await _userManager.CreateAsync(user, register.Password);

            if (!result.Succeeded)
            {
                foreach (var error in result.Errors)
                {
                    ModelState.AddModelError("", error.Description);
                }
                await transaction.RollbackAsync();
                return View("Register", new RegisterViewModel { Customer = register });


            }

            var roleResult = await _userManager.AddToRoleAsync(user, "Customer");
            if (!roleResult.Succeeded)
            {
                foreach (var error in roleResult.Errors)
                {
                    ModelState.AddModelError("", error.Description);
                }
                await transaction.RollbackAsync();
                return View("Register", new RegisterViewModel { Customer = register });

            }
            await transaction.CommitAsync();
            var token = await _userManager.GenerateEmailConfirmationTokenAsync(user);
            var callbackUrl = Url.Action("ConfirmEmail", "Account", new { userId = user.Id, token = token }, Request.Scheme);


            if (callbackUrl == null)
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



        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> RegisterBusinessOwner(
    [Bind(Prefix = "BusinessOwner")]
    RegisterBusinessOwnerViewModel registerBusiness)
        {


            if (!_fileUploadService.IsValidFile(
                registerBusiness.RegistrationCertificate))
            {
                ModelState.AddModelError(
                    "BusinessOwner.RegistrationCertificate",
                    "Registration certificate must be a valid PDF, JPG, JPEG, or PNG file (max 5 MB).");
            }

            if (!_fileUploadService.IsValidFile(
                registerBusiness.TradeLicense))
            {
                ModelState.AddModelError(
                    "BusinessOwner.TradeLicense",
                    "Trade license must be a valid PDF, JPG, JPEG, or PNG file (max 5 MB).");
            }

            if (!ModelState.IsValid)
            {
                ViewData["ActiveTab"] = "business";

                return View("Register", new RegisterViewModel
                {
                    BusinessOwner = registerBusiness
                });
            }

            var savedFiles = new List<string>();
            ApplicationUser user = null!;
            bool commitAttempted = false;

            try
            {
                await using var transaction = await _context.Database.BeginTransactionAsync();

                try
                {

                    user = new ApplicationUser
                    {
                        FullName = registerBusiness.FullName,
                        Email = registerBusiness.Email,
                        PhoneNumber = registerBusiness.PhoneNumber,
                        UserName = registerBusiness.Email
                    };

                    var result = await _userManager.CreateAsync(
                        user,
                        registerBusiness.Password);

                    if (!result.Succeeded)
                    {
                        foreach (var error in result.Errors)
                        {
                            ModelState.AddModelError(
                                "",
                                error.Description);
                        }

                        await transaction.RollbackAsync();

                        ViewData["ActiveTab"] = "business";

                        return View("Register", new RegisterViewModel
                        {
                            BusinessOwner = registerBusiness
                        });
                    }

                    var roleResult = await _userManager.AddToRoleAsync(
                        user,
                        "BusinessOwner");

                    if (!roleResult.Succeeded)
                    {
                        foreach (var error in roleResult.Errors)
                        {
                            ModelState.AddModelError(
                                "",
                                error.Description);
                        }

                        await transaction.RollbackAsync();

                        ViewData["ActiveTab"] = "business";

                        return View("Register", new RegisterViewModel
                        {
                            BusinessOwner = registerBusiness
                        });
                    }

                    var company = new Company
                    {
                        UserId = user.Id,
                        CompanyName = registerBusiness.CompanyName,
                        CompanyPhone = registerBusiness.CompanyPhone,
                        City = registerBusiness.City,
                        Address = null,
                        DepositPercentage = null,
                        Status = CompanyApprovalStatus.Pending
                    };

                    _context.Companies.Add(company);
                    await _context.SaveChangesAsync();


                    string certificateFileName =
                        await _fileUploadService.SaveFileAsync(
                            registerBusiness.RegistrationCertificate!);

                    savedFiles.Add(certificateFileName);
                    string tradeLicenseFileName =
                        await _fileUploadService.SaveFileAsync(
                            registerBusiness.TradeLicense!);

                    savedFiles.Add(tradeLicenseFileName);

                    var certificateDocument = new CompanyDocument()
                    {
                        CompanyId = company.CompanyId,
                        DocumentType = "RegistrationCertificate",
                        FilePath = certificateFileName,
                    };
                    var tradeLicenseDocument = new CompanyDocument()
                    {
                        CompanyId = company.CompanyId,
                        DocumentType = "TradeLicense",
                        FilePath = tradeLicenseFileName,
                    };


                    _context.CompanyDocuments.AddRange(certificateDocument, tradeLicenseDocument);
                    await _context.SaveChangesAsync();

                    commitAttempted = true;
                    await transaction.CommitAsync();
                }
                catch
                {
                    if (!commitAttempted)
                    {
                        bool rollbackSucceeded = false;
                        try
                        {
                            await transaction.RollbackAsync();
                            rollbackSucceeded = true;


                        }
                        catch (Exception rollbackEx)
                        {
                            _logger.LogError(rollbackEx, "Failed to roll back business registration.");
                        }

                        if (rollbackSucceeded)
                        {
                            foreach (var fileName in savedFiles)
                            {
                                try
                                {
                                    _fileUploadService.DeleteFile(fileName);
                                }
                                catch (Exception deleteEx)
                                {
                                    _logger.LogError(deleteEx, "Failed to delete file {FileName}", fileName);
                                }
                            }
                        }
                    }

                    throw;
                }

            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Business registration failed.");

                if (commitAttempted)
                {
                    TempData["ErrorMessage"] =
                        "We couldn't confirm your registration result. " +
                        "Please check your email or contact support before registering again.";

                    return RedirectToAction("Login", "Account");
                }

                ModelState.AddModelError(
                    "",
                    "An unexpected error occurred. Please try again.");



                ViewData["ActiveTab"] = "business";

                return View("Register", new RegisterViewModel
                {
                    BusinessOwner = registerBusiness
                });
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
                    Request.Scheme);

                if (callbackUrl == null)
                {
                    throw new InvalidOperationException(
                        "Could not generate confirmation link.");
                }

                var htmlMessage =
                    EmailTemplates.ConfirmationEmail(callbackUrl);

                await _emailSender.SendEmailAsync(
                    user.Email!,
                    "Confirm Your Mirhal Account",
                    htmlMessage);

                TempData["InfoMessage"] =
                    "Account created successfully. Please check your email to confirm your account.";
            }
            catch (Exception ex)
            {
                _logger.LogError(
                    ex,
                    "Failed to send business owner confirmation email.");

                TempData["InfoMessage"] =
                    "Your account was created, but the confirmation email could not be sent. Please use the resend option.";
            }

            return RedirectToAction("Login", "Account");
        }

        [HttpGet]
        public async Task<IActionResult> ConfirmEmail(string userId, string token)
        {
            if (string.IsNullOrEmpty(userId) || string.IsNullOrEmpty(token))
            {
                return BadRequest("Invalid confirmation link.");
            }

            var user = await _userManager.FindByIdAsync(userId);
            if (user == null)
            {
                return BadRequest("Invalid confirmation link.");

            }
            var result = await _userManager.ConfirmEmailAsync(user, token);
            if (result.Succeeded)
            {
                TempData["SuccessMessage"] = "Your email has been confirmed successfully. You can now log in.";

                return RedirectToAction("Login", "Account");

            }
            return BadRequest("Email confirmation failed.");
        }

        [HttpGet]
        public IActionResult Login(string? returnUrl)
        {
            if (User.Identity?.IsAuthenticated == true)
            {
                if (User.IsInRole("SystemOwner"))
                {
                    return RedirectToAction("Index", "Admin");
                }
                return RedirectToAction("Index", "Home");

            }
            var model = new LoginViewModel()
            {
                ReturnUrl = returnUrl,
            };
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
            if (user == null)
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
            if (!string.IsNullOrWhiteSpace(login.ReturnUrl) &&
                    Url.IsLocalUrl(login.ReturnUrl))
            {
                return LocalRedirect(login.ReturnUrl);
            }
            if (await _userManager.IsInRoleAsync(user, "SystemOwner"))
            {
                return RedirectToAction("Index", "Admin");
            }
            return RedirectToAction("Index", "Home");
        }

        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> Logout()
        {
            await _signInManager.SignOutAsync();
            return RedirectToAction("Login", "Account");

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

        [HttpGet]
        public IActionResult AccessDenied()
        {
            return View();
        }
    }


}
