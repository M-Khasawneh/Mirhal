namespace Mirhal.Services
{
    public class FileUploadService
    {
        private const long MaxFileSize = 5 * 1024 * 1024;

        private static readonly string[] AllowedExtensions =
        {
            ".pdf", ".jpg", ".jpeg", ".png"
        };

        private readonly string _folderPath;

        public FileUploadService(IConfiguration configuration)
        {
            string? configuredPath =
                configuration["FileStorage:CompanyDocumentsPath"];

            if (string.IsNullOrWhiteSpace(configuredPath) ||
                !Path.IsPathFullyQualified(configuredPath))
            {
                throw new InvalidOperationException(
                    "A valid absolute company documents path is required.");
            }

            _folderPath = Path.GetFullPath(configuredPath);
        }

        public bool IsValidFile(IFormFile? file)
        {
            if (file == null)
            {
                return false;
            }

            if (file.Length == 0 || file.Length > MaxFileSize)
            {
                return false;
            }

            string extension = Path.GetExtension(file.FileName)
                .ToLowerInvariant();

            if (!AllowedExtensions.Contains(extension))
            {
                return false;
            }

            try
            {
                using var stream = file.OpenReadStream();

                if (extension == ".pdf")
                {
                    byte[] header = new byte[5];
                    stream.ReadExactly(header);

                    byte[] signature =
                    {
                        0x25, 0x50, 0x44, 0x46, 0x2D
                    };

                    return header.SequenceEqual(signature);
                }

                if (extension == ".jpg" || extension == ".jpeg")
                {
                    byte[] header = new byte[3];
                    stream.ReadExactly(header);

                    byte[] signature =
                    {
                        0xFF, 0xD8, 0xFF
                    };

                    return header.SequenceEqual(signature);
                }

                if (extension == ".png")
                {
                    byte[] header = new byte[8];
                    stream.ReadExactly(header);

                    byte[] signature =
                    {
                        0x89, 0x50, 0x4E, 0x47,
                        0x0D, 0x0A, 0x1A, 0x0A
                    };

                    return header.SequenceEqual(signature);
                }
            }
            catch (EndOfStreamException)
            {
                return false;
            }
            catch (IOException)
            {
                return false;
            }

            return false;
        }

        public async Task<string> SaveFileAsync(
            IFormFile file,
            CancellationToken cancellationToken = default)
        {
            if (!IsValidFile(file))
            {
                throw new ArgumentException(
                    "Invalid uploaded document.",
                    nameof(file));
            }

            Directory.CreateDirectory(_folderPath);

            string extension = Path.GetExtension(file.FileName)
                .ToLowerInvariant();

            string fileName =
                $"{Guid.NewGuid():N}{extension}";

            string fullPath = Path.Combine(_folderPath, fileName);

            try
            {
                await using (var fileStream = new FileStream(
                    fullPath,
                    FileMode.CreateNew,
                    FileAccess.Write,
                    FileShare.None))
                {
                    await file.CopyToAsync(
                        fileStream,
                        cancellationToken);
                }

                return fileName;
            }
            catch
            {
                if (File.Exists(fullPath))
                {
                    try
                    {
                        File.Delete(fullPath);
                    }
                    catch (IOException)
                    {
                    }
                    catch (UnauthorizedAccessException)
                    {
                    }
                }

                throw;
            }
        }

        public void DeleteFile(string fileName)
        {
            if (string.IsNullOrWhiteSpace(fileName) ||
                Path.GetFileName(fileName) != fileName)
            {
                throw new ArgumentException(
                    "Invalid stored file name.",
                    nameof(fileName));
            }

            string fullPath = Path.Combine(_folderPath, fileName);

            if (File.Exists(fullPath))
            {
                File.Delete(fullPath);
            }
        }



        public string? GetFilePath(string fileName)
        {
            if (string.IsNullOrWhiteSpace(fileName) ||
                Path.GetFileName(fileName) != fileName)
            {
                return null;
            }

            string extension = Path.GetExtension(fileName)
                .ToLowerInvariant();

            if (!AllowedExtensions.Contains(extension))
            {
                return null;
            }

            string nameWithoutExtension =
                Path.GetFileNameWithoutExtension(fileName);

            if (!Guid.TryParseExact(nameWithoutExtension, "N", out _))
            {
                return null;
            }

            string fullPath = Path.Combine(_folderPath, fileName);

            if (!File.Exists(fullPath))
            {
                return null;
            }

            return fullPath;
        }
    }
}
