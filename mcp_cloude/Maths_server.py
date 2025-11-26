from mcp.server.fastmcp import FastMCP

mcp = FastMCP("maths_calculator")


@mcp.tool()
def add(a: int, b: int) -> int:
    """ Adds two integers.
    
    """
    return a + b

@mcp.tool()
def multiply(a: int, b: int) -> int:
    """Multiplies two integers."""
    return a * b

@mcp.tool()
def subtract(a: int, b: int) -> int:
    """Subtracts two integers."""
    return a - b

@mcp.tool()
def divide(a: int, b: int) -> float:
    """Divides two integers."""
    if b == 0:
        raise ValueError("Division by zero is not allowed.")
    return a / b