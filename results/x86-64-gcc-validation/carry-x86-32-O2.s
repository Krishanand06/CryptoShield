	.file	"carry.c"
	.text
	.p2align 4
	.globl	wide_add
	.type	wide_add, @function
wide_add:
.LFB0:
	.cfi_startproc
	movl	12(%esp), %eax
	movl	16(%esp), %edx
	addl	4(%esp), %eax
	adcl	8(%esp), %edx
	ret
	.cfi_endproc
.LFE0:
	.size	wide_add, .-wide_add
	.p2align 4
	.globl	word_add
	.type	word_add, @function
word_add:
.LFB1:
	.cfi_startproc
	movl	12(%esp), %eax
	addl	4(%esp), %eax
	movl	%eax, %edx
	movl	16(%esp), %eax
	adcl	8(%esp), %eax
	xchgl	%edx, %eax
	ret
	.cfi_endproc
.LFE1:
	.size	word_add, .-word_add
	.ident	"GCC: (Debian 14.2.0-19) 14.2.0"
	.section	.note.GNU-stack,"",@progbits
