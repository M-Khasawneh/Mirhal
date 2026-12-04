using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.UI.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Mirhal.Data;
using Mirhal.Models.Entities;
using Mirhal.Models.Enums;
using Mirhal.Services;
using Mirhal.ViewModels;

namespace Mirhal.Controllers
{
    [Authorize(Policy = "AdminAccess")]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]

    public class AdminController : Controller
    {
        private readonly ApplicationDbContext _context;
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly FileUploadService _fileUploadService;
        private readonly IEmailSender _emailSender;
        private readonly ILogger<AdminController> _logger;

        public AdminController(ApplicationDbContext context,
            UserManager<ApplicationUser> userManager,
            FileUploadService fileUploadService,
            IEmailSender emailSender,
            ILogger<AdminController> logger)
        {
            _context = context;
            _userManager = userManager;
            _fileUploadService = fileUploadService;
            _emailSender = emailSender;
            _logger = logger;
        }
        [HttpGet]
        public async Task<IActionResult> Index()
        {
            var totalCustomers = await _userManager.GetUsersInRoleAsync("Customer");
            var totalCompanies = await _context.Companies.CountAsync();
            var pendingCompanies = await _context.Companies.CountAsync(s => s.Status == CompanyApprovalStatus.Pending);
            var approvedCompanies = await _context.Companies.CountAsync(s => s.Status == CompanyApprovalStatus.Approved);
            var rejectedCompanies = await _context.Companies.CountAsync(s => s.Status == CompanyApprovalStatus.Rejected);
            var suspendedCompanies = await _context.Companies.CountAsync(s => s.IsSuspended);

            var model = new AdminDashboardViewModel()
            {
                TotalCompanies = totalCompanies,
                PendingCompanies = pendingCompanies,
                ApprovedCompanies = approvedCompanies,
                RejectedCompanies = rejectedCompanies,
                SuspendedCompanies = suspendedCompanies,
                TotalCustomers = totalCustomers.Count

            };
            return View(model);

        }
        [HttpGet]
        public async Task<IActionResult> CompanyApplications()
        {
            var companies = await _context.Companies
                .Where(s => s.Status == CompanyApprovalStatus.Pending)
                .OrderBy(s => s.CompanyId)
                .Select(s => new CompanyApplicationViewModel
                {
                    CompanyId = s.CompanyId,
                    CompanyName = s.CompanyName,
                    OwnerName = s.User.FullName,
                    City = s.City,
                    CompanyPhone = s.CompanyPhone,
                })
                .ToListAsync();

            return View(companies);
        }
        [HttpGet]
        public async Task<IActionResult> CompanyApplicationDetails(int id)
        {
            var companyDetails = await _context.Companies
                .AsNoTracking()

                .Include(s => s.User)
                .Include(s => s.CompanyDocuments)
                .FirstOrDefaultAsync(s => s.CompanyId == id && s.Status == CompanyApprovalStatus.Pending);


            if (companyDetails == null)
            {
                TempData["ErrorMessage"] = "This application does not exist or is no longer pending review.";
                return RedirectToAction("CompanyApplications", "Admin");
            }
            return View(companyDetails);
        }


        [HttpGet]
        public async Task<IActionResult> ViewCompanyDocument(int id)
        {
            var companyDocument = await _context.CompanyDocuments
                .AsNoTracking()
                .FirstOrDefaultAsync(d => d.CompanyDocumentId == id && d.Company.Status == CompanyApprovalStatus.Pending);

            if (companyDocument == null)
            {
                return NotFound();
            }
            var filePath = _fileUploadService
        .GetFilePath(companyDocument.FilePath);

            if (filePath == null)
            {
                return NotFound();
            }

            var extension = Path.GetExtension(filePath)
                .ToLowerInvariant();

            var contentType = extension switch
            {
                ".pdf" => "application/pdf",
                ".jpg" => "image/jpeg",
                ".jpeg" => "image/jpeg",
                ".png" => "image/png",
                _ => "application/octet-stream"
            };

            Response.Headers["X-Content-Type-Options"] = "nosniff";

            return PhysicalFile(filePath, contentType);

        }
        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> ApproveCompany(int id)
        {
            // هون انا جبت معلومات اليوزر عشان بس ابعثله نتيجه القبول يكون اسمه موجود
            var approveCompany = await _context.Companies
                .Include(a => a.User)
                .FirstOrDefaultAsync(a => a.CompanyId == id &&
                a.Status == CompanyApprovalStatus.Pending);

            if (approveCompany == null)
            {
                return NotFound();
            }

            var adminId = _userManager.GetUserId(User);
            if (string.IsNullOrWhiteSpace(adminId))
            {
                return Forbid();
            }
            var auditLog = new AuditLog()
            {
                AdminId = adminId,
                Action = "ApproveCompany",
                EntityName = nameof(Company),
                EntityId = approveCompany.CompanyId.ToString(),
                OldValue = approveCompany.Status.ToString(),
                NewValue = CompanyApprovalStatus.Approved.ToString(),

            };

            _context.AuditLogs.Add(auditLog);

            approveCompany.Status = CompanyApprovalStatus.Approved;
            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateConcurrencyException)
            {
                TempData["ErrorMessage"] = "This application has already been processed or is no longer available.";
                return RedirectToAction("CompanyApplications", "Admin");

            }
            // مرحله ارسال ايميل القبول الى المستخدم 
            try
            {
                if (string.IsNullOrWhiteSpace(approveCompany.User.Email))
                {
                    throw new InvalidOperationException("The company owner does not have an email address.");
                }
                var emailBody = EmailTemplates.CompanyApprovedEmail(approveCompany.User.FullName, approveCompany.CompanyName);
                await _emailSender.SendEmailAsync(approveCompany.User.Email, "Company Application Approved | Mirhal", emailBody);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send approval email for company {CompanyId}.", approveCompany.CompanyId);

                TempData["ErrorMessage"] = "The company has been approved, but the notification email could not be sent.";

                return RedirectToAction("CompanyApplications", "Admin");
            }
            TempData["SuccessMessage"] = "The company application has been approved successfully.";

            return RedirectToAction("CompanyApplications", "Admin");

        }






        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> RejectCompany(int id, string? reason)
        {

            if (string.IsNullOrWhiteSpace(reason))
            {
                TempData["ErrorMessage"] = "A rejection reason is required.";
                return RedirectToAction("CompanyApplicationDetails", new { id });
            }
            reason = reason.Trim();
            if (reason.Length > 1000)
            {
                TempData["ErrorMessage"] = "The rejection reason cannot exceed 1000 characters.";
                return RedirectToAction("CompanyApplicationDetails", new { id });

            }
            var rejectCompany = await _context.Companies
                .Include(a => a.User)
               .FirstOrDefaultAsync(a => a.CompanyId == id &&
               a.Status == CompanyApprovalStatus.Pending);
            if (rejectCompany == null)
            {
                return NotFound();
            }
            var adminId = _userManager.GetUserId(User);
            if (string.IsNullOrWhiteSpace(adminId))
            {
                return Forbid();
            }
            var auditLog = new AuditLog()
            {
                AdminId = adminId,
                Action = "RejectCompany",
                EntityName = nameof(Company),
                EntityId = rejectCompany.CompanyId.ToString(),
                OldValue = rejectCompany.Status.ToString(),
                NewValue = CompanyApprovalStatus.Rejected.ToString(),
                Reason = reason

            };
            _context.AuditLogs.Add(auditLog);

            rejectCompany.Status = CompanyApprovalStatus.Rejected;
            try
            {

                await _context.SaveChangesAsync();
            }
            catch (DbUpdateConcurrencyException)
            {
                TempData["ErrorMessage"] = "This application has already been processed or is no longer available.";
                return RedirectToAction("CompanyApplications", "Admin");

            }

            try
            {
                if (string.IsNullOrWhiteSpace(rejectCompany.User.Email))
                {
                    throw new InvalidOperationException("The company owner does not have an email address.");
                }
                var emailBody = EmailTemplates.CompanyRejectedEmail(rejectCompany.User.FullName, rejectCompany.CompanyName, reason);
                await _emailSender.SendEmailAsync(rejectCompany.User.Email, "Company Application Rejected | Mirhal", emailBody);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send rejection email for company {CompanyId}.", rejectCompany.CompanyId);
                TempData["ErrorMessage"] = "The company has been rejected , but the notification email could not be sent.";

                return RedirectToAction("CompanyApplications", "Admin");
            }
            TempData["SuccessMessage"] = "The company application has been rejected successfully.";

            return RedirectToAction("CompanyApplications", "Admin");
        }
        [HttpGet]
        public async Task<IActionResult> Companies()
        {
            var companies = await _context.Companies
                .AsNoTracking()
                .Where(a => a.Status == CompanyApprovalStatus.Approved)
                .OrderBy(a => a.CompanyId)
                .Select(c => new ApprovedCompanyViewModel
                {
                    CompanyId = c.CompanyId,
                    CompanyName = c.CompanyName,
                    City = c.City,
                    CompanyPhone = c.CompanyPhone,
                    IsSuspended = c.IsSuspended,
                    OwnerName = c.User.FullName
                })
                .ToListAsync();

            return View(companies);
        }



        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> ReactivateCompany(int id)
        {
            var reactivateCompany = await _context.Companies
                .Include(r => r.User)
                .FirstOrDefaultAsync(r => r.CompanyId == id &&
                r.IsSuspended == true &&
                r.Status == CompanyApprovalStatus.Approved);

            if (reactivateCompany == null)
            {
                TempData["ErrorMessage"] = "The company does not exist or is not eligible for reactivation.";

                return RedirectToAction("Companies", "Admin");
            }
            var adminId = _userManager.GetUserId(User);
            if (string.IsNullOrWhiteSpace(adminId))
            {
                return Forbid();
            }
            var auditLog = new AuditLog()
            {
                AdminId = adminId,
                Action = "ReactivateCompany",
                EntityName = nameof(Company),
                EntityId = reactivateCompany.CompanyId.ToString(),
                OldValue = reactivateCompany.IsSuspended.ToString(),
                NewValue = false.ToString(),
            };
            _context.AuditLogs.Add(auditLog);
            reactivateCompany.IsSuspended = false;
            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateConcurrencyException)
            {
                TempData["ErrorMessage"] = "The company status has already been changed.";

                return RedirectToAction("Companies", "Admin");

            }
            try
            {
                if (string.IsNullOrWhiteSpace(reactivateCompany.User.Email))
                {
                    throw new InvalidOperationException("The company owner does not have an email address.");
                }
                var emailBody = EmailTemplates.CompanyReactivatedEmail(reactivateCompany.User.FullName, reactivateCompany.CompanyName);
                await _emailSender.SendEmailAsync(reactivateCompany.User.Email, "Company Reactivated | Mirhal", emailBody);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send reactivated email for company {CompanyId}.", reactivateCompany.CompanyId);
                TempData["ErrorMessage"] = "The company has been reactivated, but the notification email could not be sent.";

                return RedirectToAction("Companies", "Admin");

            }
            TempData["SuccessMessage"] = "The company has been reactivated successfully.";

            return RedirectToAction("Companies", "Admin");

        }



        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> SuspendCompany(int id, string? reason)
        {
            if (string.IsNullOrWhiteSpace(reason))
            {
                TempData["ErrorMessage"] = "A suspension reason is required.";
                return RedirectToAction("Companies", "Admin");
            }
            reason = reason.Trim();
            if (reason.Length > 1000)
            {
                TempData["ErrorMessage"] = "The suspension reason cannot exceed 1000 characters.";
                return RedirectToAction("Companies", "Admin");

            }
            var suspendCompany = await _context.Companies
                .Include(s => s.User)
                .FirstOrDefaultAsync(s => s.CompanyId == id &&
            s.IsSuspended == false &&
            s.Status == CompanyApprovalStatus.Approved);

            if (suspendCompany == null)
            {
                TempData["ErrorMessage"] = "The company does not exist or is not eligible for suspension.";

                return RedirectToAction("Companies", "Admin");
            }
            var adminId = _userManager.GetUserId(User);
            if (string.IsNullOrWhiteSpace(adminId))
            {
                return Forbid();
            }
            var auditLog = new AuditLog()
            {
                AdminId = adminId,
                Action = "SuspendCompany",
                EntityName = nameof(Company),
                EntityId = suspendCompany.CompanyId.ToString(),
                OldValue = suspendCompany.IsSuspended.ToString(),
                NewValue = true.ToString(),
                Reason = reason,
            };
            _context.AuditLogs.Add(auditLog);
            suspendCompany.IsSuspended = true;
            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateConcurrencyException)
            {
                TempData["ErrorMessage"] = "The company status has already been changed.";

                return RedirectToAction("Companies", "Admin");

            }
            try
            {
                if (string.IsNullOrWhiteSpace(suspendCompany.User.Email))
                {
                    throw new InvalidOperationException("The company owner does not have an email address.");
                }
                var emailBody = EmailTemplates.CompanySuspendedEmail(suspendCompany.User.FullName, suspendCompany.CompanyName, reason);
                await _emailSender.SendEmailAsync(suspendCompany.User.Email, "Company Suspended | Mirhal", emailBody);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send Suspended email for company {CompanyId}.", suspendCompany.CompanyId);
                TempData["ErrorMessage"] = "The company has been suspended, but the notification email could not be sent.";
                return RedirectToAction("Companies", "Admin");

            }
            TempData["SuccessMessage"] = "The company has been suspended successfully.";

            return RedirectToAction("Companies", "Admin");

        }
    }
}
