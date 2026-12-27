-- multiply/divide negative numbers

function Generate(document)
    local a = math.random(2, 10)
    local b = math.random(2, 10)

    local a_sign = math.random(0, 1) * 2 - 1
    local b_sign = math.random(0, 1) * 2 - 1

    if a_sign > 0 then
        -- at least one of them must be negative
        b_sign = -1
    end

    a = a * a_sign
    b = b * b_sign

    document.paragraph("Multiply.");

    document.math.display(
        document.math.expression(
            document.math.integer(a),
            document.math.MUL,
            document.math.integer(b)
        )
    )

    document.submit.multiplechoice(
        document.submit.option(
            a * b,
            true
        ),
        document.submit.option(
            a * b * -1,
            false
        )
    )
end
