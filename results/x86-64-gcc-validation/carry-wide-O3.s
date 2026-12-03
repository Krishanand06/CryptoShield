	.file	"carry.c"
	.text
	.p2align 4
	.globl	wide_add
	.type	wide_add, @function
wide_add:
.LFB0:
	.cfi_startproc
	leaq	(%rdi,%rsi), %rax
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
	movl	%esi, %ecx
	xorl	%edx, %edx
	movq	%rdi, %rax
	addl	%edi, %ecx
	setc	%dl
	shrq	$32, %rsi
	shrq	$32, %rax
	addb	$-1, %dl
	movl	%ecx, %edx
	adcl	%esi, %eax
	salq	$32, %rax
	orq	%rdx, %rax
	ret
	.cfi_endproc
.LFE1:
	.size	word_add, .-word_add
	.ident	"GCC: (Debian 14.2.0-19) 14.2.0"
	.section	.note.GNU-stack,"",@progbits
