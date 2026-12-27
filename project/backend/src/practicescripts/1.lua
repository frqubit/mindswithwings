-- two-step equations

function Generate(document)
    local m = math.random(2, 10)
    local b = math.random(-15, 15)

    while b == 0 do
        b = math.random(-15, 15)
    end

    local answer = math.random(3, 20)

    local eq = m * answer + b

    local wrong1 = eq - b
    local wrong2 = math.floor(eq / m) - b
    if wrong2 == answer then
        wrong2 = (eq + b) * m
    end

    local wrong3 = eq + b

    document.paragraph("Solve the equation.")

    local middle_op = document.math.ADD
    if b < 0 then
        middle_op = document.math.SUB
    end

    document.math.display(
        document.math.equation(
            document.math.expression(
                document.math.singleterm(
                    document.math.integer(m),
                    document.math.variable('x')
                ),
                middle_op,
                document.math.integer(math.abs(b))
            ),
            document.math.expression(
                document.math.integer(eq)
            )
        )
    )


    document.submit.multiplechoice(
        document.submit.option(
            answer,
            true
        ),
        document.submit.option(
            wrong1, false
        ),
        document.submit.option(
            wrong2, false
        ),
        document.submit.option(
            wrong3, false
        )
    )
end
