namespace Capybara.Shared;

/// <summary>
/// Thrown when a value that must not be null (such as a deserialized HTTP
/// response body) comes back null.
/// </summary>
public class NoNullAllowedException : Exception
{
    public NoNullAllowedException()
    {
    }

    public NoNullAllowedException(string message)
        : base(message)
    {
    }

    public NoNullAllowedException(string message, Exception innerException)
        : base(message, innerException)
    {
    }
}
