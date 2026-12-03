	.file	"engine.c"
	.text
	.type	addmod, @function
addmod:
.LFB0:
	.cfi_startproc
	pushq	%rbp
	.cfi_def_cfa_offset 16
	.cfi_offset 6, -16
	movq	%rsp, %rbp
	.cfi_def_cfa_register 6
	movl	%edi, -20(%rbp)
	movl	%esi, -24(%rbp)
	movl	-20(%rbp), %edx
	movl	-24(%rbp), %eax
	addl	%edx, %eax
	movl	%eax, -4(%rbp)
	movl	-4(%rbp), %eax
	subl	$2147483647, %eax
	movl	%eax, -8(%rbp)
	movl	-8(%rbp), %eax
	sarl	$31, %eax
	andl	$2147483647, %eax
	movl	%eax, %edx
	movl	-8(%rbp), %eax
	addl	%edx, %eax
	popq	%rbp
	.cfi_def_cfa 7, 8
	ret
	.cfi_endproc
.LFE0:
	.size	addmod, .-addmod
	.type	mulmod, @function
mulmod:
.LFB1:
	.cfi_startproc
	pushq	%rbp
	.cfi_def_cfa_offset 16
	.cfi_offset 6, -16
	movq	%rsp, %rbp
	.cfi_def_cfa_register 6
	subq	$24, %rsp
	movl	%edi, -20(%rbp)
	movl	%esi, -24(%rbp)
	movl	$0, -4(%rbp)
	movl	$0, -8(%rbp)
	jmp	.L4
.L5:
	movl	-24(%rbp), %eax
	andl	$1, %eax
	negl	%eax
	movl	%eax, -12(%rbp)
	movl	-20(%rbp), %eax
	andl	-12(%rbp), %eax
	movl	%eax, %edx
	movl	-4(%rbp), %eax
	movl	%edx, %esi
	movl	%eax, %edi
	call	addmod
	movl	%eax, -4(%rbp)
	movl	-20(%rbp), %edx
	movl	-20(%rbp), %eax
	movl	%edx, %esi
	movl	%eax, %edi
	call	addmod
	movl	%eax, -20(%rbp)
	shrl	-24(%rbp)
	addl	$1, -8(%rbp)
.L4:
	cmpl	$30, -8(%rbp)
	jbe	.L5
	movl	-4(%rbp), %eax
	leave
	.cfi_def_cfa 7, 8
	ret
	.cfi_endproc
.LFE1:
	.size	mulmod, .-mulmod
	.type	swap, @function
swap:
.LFB2:
	.cfi_startproc
	pushq	%rbp
	.cfi_def_cfa_offset 16
	.cfi_offset 6, -16
	movq	%rsp, %rbp
	.cfi_def_cfa_register 6
	movq	%rdi, -24(%rbp)
	movq	%rsi, -32(%rbp)
	movl	%edx, -36(%rbp)
	movq	-24(%rbp), %rax
	movl	(%rax), %edx
	movq	-32(%rbp), %rax
	movl	(%rax), %eax
	xorl	%eax, %edx
	movl	-36(%rbp), %eax
	negl	%eax
	andl	%edx, %eax
	movl	%eax, -4(%rbp)
	movq	-24(%rbp), %rax
	movl	(%rax), %eax
	xorl	-4(%rbp), %eax
	movl	%eax, %edx
	movq	-24(%rbp), %rax
	movl	%edx, (%rax)
	movq	-32(%rbp), %rax
	movl	(%rax), %eax
	xorl	-4(%rbp), %eax
	movl	%eax, %edx
	movq	-32(%rbp), %rax
	movl	%edx, (%rax)
	nop
	popq	%rbp
	.cfi_def_cfa 7, 8
	ret
	.cfi_endproc
.LFE2:
	.size	swap, .-swap
	.globl	sm
	.type	sm, @function
sm:
.LFB3:
	.cfi_startproc
	pushq	%rbp
	.cfi_def_cfa_offset 16
	.cfi_offset 6, -16
	movq	%rsp, %rbp
	.cfi_def_cfa_register 6
	subq	$24, %rsp
	movl	%edi, -20(%rbp)
	movl	%esi, -24(%rbp)
	movl	$1, -4(%rbp)
	movl	-20(%rbp), %edx
	movl	%edx, %ecx
	movq	%rcx, %rax
	addq	%rax, %rax
	addq	%rcx, %rax
	shrq	$32, %rax
	movl	%edx, %ecx
	subl	%eax, %ecx
	shrl	%ecx
	addl	%ecx, %eax
	shrl	$30, %eax
	movl	%eax, %ecx
	movl	%ecx, %eax
	sall	$31, %eax
	subl	%ecx, %eax
	subl	%eax, %edx
	movl	%edx, -20(%rbp)
	movl	$31, -8(%rbp)
	jmp	.L9
.L11:
	movl	-4(%rbp), %edx
	movl	-4(%rbp), %eax
	movl	%edx, %esi
	movl	%eax, %edi
	call	mulmod
	movl	%eax, -4(%rbp)
	movl	-8(%rbp), %eax
	movl	-24(%rbp), %edx
	movl	%eax, %ecx
	shrl	%cl, %edx
	movl	%edx, %eax
	andl	$1, %eax
	testl	%eax, %eax
	je	.L10
	movl	-20(%rbp), %edx
	movl	-4(%rbp), %eax
	movl	%edx, %esi
	movl	%eax, %edi
	call	mulmod
	movl	%eax, -4(%rbp)
.L10:
	subl	$1, -8(%rbp)
.L9:
	cmpl	$0, -8(%rbp)
	jns	.L11
	movl	-4(%rbp), %eax
	leave
	.cfi_def_cfa 7, 8
	ret
	.cfi_endproc
.LFE3:
	.size	sm, .-sm
	.globl	sma
	.type	sma, @function
sma:
.LFB4:
	.cfi_startproc
	pushq	%rbp
	.cfi_def_cfa_offset 16
	.cfi_offset 6, -16
	movq	%rsp, %rbp
	.cfi_def_cfa_register 6
	subq	$40, %rsp
	movl	%edi, -36(%rbp)
	movl	%esi, -40(%rbp)
	movl	$1, -4(%rbp)
	movl	-36(%rbp), %edx
	movl	%edx, %ecx
	movq	%rcx, %rax
	addq	%rax, %rax
	addq	%rcx, %rax
	shrq	$32, %rax
	movl	%edx, %ecx
	subl	%eax, %ecx
	shrl	%ecx
	addl	%ecx, %eax
	shrl	$30, %eax
	movl	%eax, %ecx
	movl	%ecx, %eax
	sall	$31, %eax
	subl	%ecx, %eax
	subl	%eax, %edx
	movl	%edx, -36(%rbp)
	movl	$31, -8(%rbp)
	jmp	.L14
.L15:
	movl	-4(%rbp), %edx
	movl	-4(%rbp), %eax
	movl	%edx, %esi
	movl	%eax, %edi
	call	mulmod
	movl	%eax, -12(%rbp)
	movl	-36(%rbp), %edx
	movl	-12(%rbp), %eax
	movl	%edx, %esi
	movl	%eax, %edi
	call	mulmod
	movl	%eax, -16(%rbp)
	movl	-8(%rbp), %eax
	movl	-40(%rbp), %edx
	movl	%eax, %ecx
	shrl	%cl, %edx
	movl	%edx, %eax
	andl	$1, %eax
	negl	%eax
	movl	%eax, -20(%rbp)
	movl	-20(%rbp), %eax
	notl	%eax
	andl	-12(%rbp), %eax
	movl	%eax, %edx
	movl	-16(%rbp), %eax
	andl	-20(%rbp), %eax
	orl	%edx, %eax
	movl	%eax, -4(%rbp)
	subl	$1, -8(%rbp)
.L14:
	cmpl	$0, -8(%rbp)
	jns	.L15
	movl	-4(%rbp), %eax
	leave
	.cfi_def_cfa 7, 8
	ret
	.cfi_endproc
.LFE4:
	.size	sma, .-sma
	.globl	ladder
	.type	ladder, @function
ladder:
.LFB5:
	.cfi_startproc
	pushq	%rbp
	.cfi_def_cfa_offset 16
	.cfi_offset 6, -16
	movq	%rsp, %rbp
	.cfi_def_cfa_register 6
	subq	$24, %rsp
	movl	%edi, -20(%rbp)
	movl	%esi, -24(%rbp)
	movl	$1, -12(%rbp)
	movl	-20(%rbp), %ecx
	movl	%ecx, %edx
	movq	%rdx, %rax
	addq	%rax, %rax
	addq	%rdx, %rax
	shrq	$32, %rax
	movl	%ecx, %edx
	subl	%eax, %edx
	shrl	%edx
	addl	%edx, %eax
	shrl	$30, %eax
	movl	%eax, %edx
	sall	$31, %edx
	subl	%eax, %edx
	movl	%ecx, %eax
	subl	%edx, %eax
	movl	%eax, -16(%rbp)
	movl	$31, -4(%rbp)
	jmp	.L18
.L19:
	movl	-4(%rbp), %eax
	movl	-24(%rbp), %edx
	movl	%eax, %ecx
	shrl	%cl, %edx
	movl	%edx, %eax
	andl	$1, %eax
	movl	%eax, -8(%rbp)
	movl	-8(%rbp), %edx
	leaq	-16(%rbp), %rcx
	leaq	-12(%rbp), %rax
	movq	%rcx, %rsi
	movq	%rax, %rdi
	call	swap
	movl	-16(%rbp), %edx
	movl	-12(%rbp), %eax
	movl	%edx, %esi
	movl	%eax, %edi
	call	mulmod
	movl	%eax, -16(%rbp)
	movl	-12(%rbp), %edx
	movl	-12(%rbp), %eax
	movl	%edx, %esi
	movl	%eax, %edi
	call	mulmod
	movl	%eax, -12(%rbp)
	movl	-8(%rbp), %edx
	leaq	-16(%rbp), %rcx
	leaq	-12(%rbp), %rax
	movq	%rcx, %rsi
	movq	%rax, %rdi
	call	swap
	subl	$1, -4(%rbp)
.L18:
	cmpl	$0, -4(%rbp)
	jns	.L19
	movl	-12(%rbp), %eax
	leave
	.cfi_def_cfa 7, 8
	ret
	.cfi_endproc
.LFE5:
	.size	ladder, .-ladder
	.local	sink
	.comm	sink,4,4
	.type	now_ns, @function
now_ns:
.LFB6:
	.cfi_startproc
	pushq	%rbp
	.cfi_def_cfa_offset 16
	.cfi_offset 6, -16
	movq	%rsp, %rbp
	.cfi_def_cfa_register 6
	subq	$16, %rsp
	leaq	-16(%rbp), %rax
	movq	%rax, %rsi
	movl	$1, %edi
	call	clock_gettime@PLT
	movq	-16(%rbp), %rax
	imulq	$1000000000, %rax, %rax
	movq	-8(%rbp), %rdx
	addq	%rdx, %rax
	leave
	.cfi_def_cfa 7, 8
	ret
	.cfi_endproc
.LFE6:
	.size	now_ns, .-now_ns
	.globl	measure
	.type	measure, @function
measure:
.LFB7:
	.cfi_startproc
	pushq	%rbp
	.cfi_def_cfa_offset 16
	.cfi_offset 6, -16
	movq	%rsp, %rbp
	.cfi_def_cfa_register 6
	subq	$80, %rsp
	movl	%edi, -36(%rbp)
	movq	%rsi, -48(%rbp)
	movq	%rdx, -56(%rbp)
	movq	%rcx, -64(%rbp)
	movq	%r8, -72(%rbp)
	movl	%r9d, -40(%rbp)
	movl	-36(%rbp), %eax
	leaq	0(,%rax,8), %rdx
	leaq	functions.0(%rip), %rax
	movq	(%rdx,%rax), %rax
	movq	%rax, -32(%rbp)
	movq	$0, -8(%rbp)
	jmp	.L24
.L27:
	call	now_ns
	movq	%rax, -24(%rbp)
	movl	$0, -12(%rbp)
	jmp	.L25
.L26:
	movq	-32(%rbp), %rcx
	movq	-8(%rbp), %rax
	leaq	0(,%rax,4), %rdx
	movq	-56(%rbp), %rax
	addq	%rdx, %rax
	movl	(%rax), %edx
	movq	-8(%rbp), %rax
	leaq	0(,%rax,4), %rsi
	movq	-48(%rbp), %rax
	addq	%rsi, %rax
	movl	(%rax), %eax
	movl	%edx, %esi
	movl	%eax, %edi
	call	*%rcx
	movl	%eax, sink(%rip)
	addl	$1, -12(%rbp)
.L25:
	movl	-12(%rbp), %eax
	cmpl	-40(%rbp), %eax
	jb	.L26
	call	now_ns
	movq	-8(%rbp), %rdx
	leaq	0(,%rdx,8), %rcx
	movq	-64(%rbp), %rdx
	addq	%rcx, %rdx
	subq	-24(%rbp), %rax
	movq	%rax, (%rdx)
	addq	$1, -8(%rbp)
.L24:
	movq	-8(%rbp), %rax
	cmpq	-72(%rbp), %rax
	jb	.L27
	nop
	nop
	leave
	.cfi_def_cfa 7, 8
	ret
	.cfi_endproc
.LFE7:
	.size	measure, .-measure
	.section	.data.rel.ro.local,"aw"
	.align 16
	.type	functions.0, @object
	.size	functions.0, 24
functions.0:
	.quad	sm
	.quad	sma
	.quad	ladder
	.ident	"GCC: (Debian 14.2.0-19) 14.2.0"
	.section	.note.GNU-stack,"",@progbits
