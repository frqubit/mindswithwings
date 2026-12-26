function Generate(document)
    local m = math.random(2, 10)
    local b = math.random(-15, 15)

    local answer = math.random(3, 20)

    local eq = m * answer + b

    local wrong1 = eq - b
    local wrong2 = (eq - b) * m
    local wrong3 = eq + b

    document.layout(
        document.paragraph("Solve the equation."),
        document.math.equation(
            document.math.expression(
                document.math.singleterm(
                    document.math.integer(m),
                    document.math.variable('x')
                ),
                document.math.ADD,
                document.math.integer(b)
            ),
            document.math.expression(
                document.math.integer(eq)
            )
        ),
        document.submit.multiplechoice(
            {
                answer,
                wrong1,
                wrong2,
                wrong3,
            },
            0
        )
    )
end
