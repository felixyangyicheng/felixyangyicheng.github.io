using Capybara.Models.Enums;

namespace Capybara.HashCheckService;

public class HashServiceFactory
{
    public IHashService Create(HashTypeEnum hashType)
    {
        return new HashService(hashType);
    }
}
